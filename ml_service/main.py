from pathlib import Path
from io import StringIO
import json
import math
import os

# Keep numerical libraries from creating unnecessary worker threads on small instances.
os.environ.setdefault('OMP_NUM_THREADS', '1')
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
os.environ.setdefault('MKL_NUM_THREADS', '1')
os.environ.setdefault('NUMEXPR_NUM_THREADS', '1')

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

BASE = Path(__file__).resolve().parent
SAVED = BASE / 'saved_models'

# The free Render instance runs only the SVM model to reduce RAM usage.
NAMES = ['svm']
features = list(joblib.load(SAVED / 'feature_columns.joblib'))
encoder = joblib.load(SAVED / 'label_encoder.joblib')
models = {'svm': joblib.load(SAVED / 'svm.joblib')}
data = pd.read_csv(BASE / 'data' / 'cleaned_dataset.csv')

app = FastAPI(title='Major Recommendation ML')
app.mount('/results', StaticFiles(directory=BASE / 'results'), name='results')


def scalar(value):
    value = value.item() if hasattr(value, 'item') else value
    return None if isinstance(value, float) and not math.isfinite(value) else value


schema = []
for name in features:
    col = data[name].dropna()
    numeric = pd.api.types.is_numeric_dtype(col)
    schema.append(dict(
        name=name,
        type='number' if numeric else 'category',
        nullable=bool(data[name].isna().any()),
        integer=bool(pd.api.types.is_integer_dtype(col)),
        minimum=scalar(col.min()) if numeric else None,
        maximum=scalar(col.max()) if numeric else None,
        options=[] if numeric else sorted(col.astype(str).unique().tolist())
    ))


class Prediction(BaseModel):
    model: str = 'svm'
    features: dict


class Batch(BaseModel):
    model: str = 'svm'
    csv: str | None = None


@app.get('/health')
def health():
    return {'status': 'ok', 'models': NAMES}


@app.get('/schema')
def get_schema():
    return {
        'features': schema,
        'models': NAMES,
        'classes': encoder.classes_.tolist(),
        'records': len(data),
        'sample': json.loads(data[features].iloc[0].to_json())
    }


@app.get('/metrics')
def metrics():
    result = {}
    for name in ['model_comparison', 'test_metrics', 'cross_validation', 'feature_importance', 'tuning_results']:
        path = BASE / 'results' / f'{name}.json'
        if path.exists():
            result[name] = json.loads(path.read_text(encoding='utf-8-sig'))
    return result


def predict(name, frame):
    if name != 'svm':
        raise HTTPException(400, 'Only the svm model is available on this deployment')
    if any(f not in frame for f in features):
        missing = ', '.join(f for f in features if f not in frame)
        raise HTTPException(400, 'Missing feature columns: ' + missing)

    frame = frame[features].copy()
    for field in schema:
        key = field['name']
        col = frame[key]
        if field['type'] == 'number':
            converted = pd.to_numeric(col, errors='coerce')
            if (col.notna() & converted.isna()).any() or converted.isin([float('inf'), float('-inf')]).any():
                raise HTTPException(400, f'Invalid number: {key}')
            if ((converted < field['minimum']) | (converted > field['maximum'])).any():
                raise HTTPException(400, f'Outside dataset range: {key}')
            if field['integer'] and ((converted.dropna() % 1) != 0).any():
                raise HTTPException(400, f'Integer required: {key}')
            frame[key] = converted
        else:
            if (~col.dropna().isin(field['options'])).any():
                raise HTTPException(400, f'Unknown category: {key}')
        if not field['nullable'] and frame[key].isna().any():
            raise HTTPException(400, f'Required: {key}')

    frame = frame.where(frame.notna(), float('nan'))
    return encoder.inverse_transform(models['svm'].predict(frame)).tolist()


def explain_prediction(name, values, group):
    # Compare the selected class with one-feature reference replacements.
    frame = pd.DataFrame([values], columns=features)
    variants = []
    keys = []
    for field in schema:
        key = field['name']
        if pd.isna(frame.at[0, key]):
            continue
        col = data[key].dropna()
        if col.empty:
            continue
        ref = col.median() if field['type'] == 'number' else col.mode().iloc[0]
        if field['integer']:
            ref = int(round(ref))
        if ref == frame.at[0, key]:
            continue
        row = frame.copy()
        row.at[0, key] = ref
        variants.append(row)
        keys.append(key)

    if not variants:
        return []

    batch_frame = pd.concat([frame] + variants, ignore_index=True)
    labels = predict(name, batch_frame)
    model = models['svm']
    scores = None
    try:
        class_index = list(model.classes_).index(encoder.transform([group])[0])
        if hasattr(model, 'predict_proba'):
            scores = model.predict_proba(batch_frame)[:, class_index]
        elif hasattr(model, 'decision_function'):
            matrix = model.decision_function(batch_frame)
            if matrix.ndim == 2 and matrix.shape[1] == len(model.classes_):
                scores = matrix[:, class_index]
    except (AttributeError, ValueError, IndexError):
        pass

    result = []
    for index, key in enumerate(keys, 1):
        changed = labels[index] != group
        drop = float(scores[0] - scores[index]) if scores is not None else 0.0
        if changed or drop > 1e-8:
            result.append((changed, drop, dict(
                feature=key,
                value=scalar(frame.at[0, key]),
                changed=changed
            )))
    result.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [item[2] for item in result[:4]]


def rank_specializations(values, group):
    subset = data.loc[data['major_group'] == group].copy()
    if subset.empty:
        return []

    distances = {}
    for field in schema:
        key = field['name']
        value = values.get(key)
        if value is None:
            continue
        if field['type'] == 'number':
            span = field['maximum'] - field['minimum']
            if not span:
                continue
            distances[key] = ((subset[key] - float(value)).abs() / span).clip(0, 1)
        else:
            distances[key] = (subset[key] != value).astype(float).where(subset[key].notna())

    if not distances:
        return []

    dist = pd.DataFrame(distances, index=subset.index)
    subset['_distance'] = dist.fillna(1).mean(axis=1)

    catalog = {}
    catalog_path = BASE / 'data' / 'admission_catalog.csv'
    if catalog_path.exists():
        for row in pd.read_csv(catalog_path).to_dict('records'):
            grade = row.get('acceptance_grade')
            source = row.get('source')
            year = row.get('year')
            if (pd.notna(grade) and pd.notna(source) and pd.notna(year)
                    and str(source).startswith('https://') and 0 <= float(grade) <= 100):
                catalog[row['university_major']] = (float(grade), str(source), str(year))

    ranked = []
    for major, rows in subset.groupby('university_major'):
        nearest = rows.nsmallest(10, '_distance')
        matches = dist.loc[nearest.index].fillna(1).mean().sort_values()
        matched_keys = [key for key in matches.index if matches[key] <= 0.15][:3]
        grade, source, year = catalog.get(major, (None, None, None))
        ranked.append((float(nearest['_distance'].mean()), str(major), dict(
            majorName=str(major),
            acceptanceGrade=grade,
            source=source,
            year=year,
            matchedFeatures=matched_keys
        )))

    ranked.sort(key=lambda item: (item[0], item[1]))
    return [item[2] for item in ranked[:3]]


@app.post('/predict')
def single(body: Prediction):
    group = predict(body.model, pd.DataFrame([body.features]))[0]
    return {
        'model': 'svm',
        'major_group': group,
        'explanation': explain_prediction('svm', body.features, group),
        'specializations': rank_specializations(body.features, group)
    }


@app.post('/batch')
def batch(body: Batch):
    try:
        frame = pd.read_csv(StringIO(body.csv)) if body.csv is not None else data
    except Exception:
        raise HTTPException(400, 'Invalid CSV')
    if not 0 < len(frame) <= 20000:
        raise HTTPException(400, 'CSV must contain 1 to 20000 rows')
    labels = predict(body.model, frame)
    return {'model': 'svm', 'count': len(labels), 'predictions': labels}
