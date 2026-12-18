from pathlib import Path
from io import StringIO
import json
import math
import numpy as np
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

BASE = Path(__file__).resolve().parent
SAVED = BASE / 'saved_models'
NAMES = ['naive_bayes', 'decision_tree', 'random_forest', 'xgboost', 'svm']
features = list(joblib.load(SAVED / 'feature_columns.joblib'))
encoder = joblib.load(SAVED / 'label_encoder.joblib')
models = {name: joblib.load(SAVED / f'{name}.joblib') for name in NAMES}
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
    schema.append(dict(name=name, type='number' if numeric else 'category', nullable=bool(data[name].isna().any()), integer=bool(pd.api.types.is_integer_dtype(col)), minimum=scalar(col.min()) if numeric else None, maximum=scalar(col.max()) if numeric else None, options=[] if numeric else sorted(col.astype(str).unique().tolist())))

class Prediction(BaseModel):
    model: str = 'svm'
    features: dict

class Batch(BaseModel):
    model: str = 'svm'
    csv: str | None = None

@app.get('/health')
def health():
    return {'status':'ok','models':NAMES}

@app.get('/schema')
def get_schema():
    return {'features':schema,'models':NAMES,'classes':encoder.classes_.tolist(),'records':len(data),'sample':json.loads(data[features].iloc[0].to_json())}

@app.get('/metrics')
def metrics():
    result = {}
    for name in ['model_comparison','test_metrics','cross_validation','feature_importance','tuning_results']:
        path = BASE / 'results' / f'{name}.json'
        if path.exists():
            result[name] = json.loads(path.read_text(encoding='utf-8-sig'))
    return result

def predict(name, frame):
    if name not in models: raise HTTPException(400, 'Unknown model')
    if any(f not in frame for f in features): raise HTTPException(400, 'Missing feature columns: '+', '.join(f for f in features if f not in frame))
    frame = frame[features].copy()
    for field in schema:
        key=field['name']; col=frame[key]
        if field['type']=='number':
            converted=pd.to_numeric(col,errors='coerce')
            if (col.notna() & converted.isna()).any() or converted.isin([float('inf'),float('-inf')]).any(): raise HTTPException(400, f'Invalid number: {key}')
            if ((converted < field['minimum']) | (converted > field['maximum'])).any(): raise HTTPException(400, f'Outside dataset range: {key}')
            if field['integer'] and ((converted.dropna()%1)!=0).any(): raise HTTPException(400, f'Integer required: {key}')
            frame[key]=converted
        else:
            if (~col.dropna().isin(field['options'])).any(): raise HTTPException(400, f'Unknown category: {key}')
        if not field['nullable'] and frame[key].isna().any(): raise HTTPException(400, f'Required: {key}')
    frame=frame.where(frame.notna(),float('nan'))
    return encoder.inverse_transform(models[name].predict(frame)).tolist()


def explain_prediction(name, values, group):
    # Compare the selected class with one-feature reference replacements.
    frame = pd.DataFrame([values], columns=features)
    variants, keys = [], []
    for field in schema:
        k = field['name']
        if pd.isna(frame.at[0,k]): continue
        col = data[k].dropna()
        if col.empty: continue
        ref = col.median() if field['type']=='number' else col.mode().iloc[0]
        if field['integer']: ref = int(round(ref))
        if ref == frame.at[0,k]: continue
        row = frame.copy(); row.at[0,k] = ref
        variants.append(row); keys.append(k)
    if not variants: return []
    batch = pd.concat([frame]+variants, ignore_index=True)
    labels = predict(name,batch)
    model = models[name]
    scores = None
    try:
        idx = list(model.classes_).index(encoder.transform([group])[0])
        if hasattr(model,'predict_proba'):
            scores = model.predict_proba(batch)[:,idx]
        elif hasattr(model,'decision_function') and getattr(model.steps[-1][1],'decision_function_shape','ovr') != 'ovo':
            matrix = model.decision_function(batch)
            if matrix.ndim == 2 and matrix.shape[1] == len(model.classes_): scores = matrix[:,idx]
    except (AttributeError, ValueError, IndexError): pass
    result = []
    for i,k in enumerate(keys,1):
        changed = labels[i] != group
        drop = float(scores[0]-scores[i]) if scores is not None else 0.0
        if changed or drop > 1e-8:
            result.append((changed,drop,dict(feature=k,value=scalar(frame.at[0,k]),changed=changed)))
    result.sort(key=lambda x:(x[0],x[1]),reverse=True)
    return [x[2] for x in result[:4]]

def rank_specializations(values, group):
    subset = data.loc[data['major_group']==group].copy()
    if subset.empty: return []
    distances = {}
    for field in schema:
        k = field['name']; v = values.get(k)
        if v is None: continue
        if field['type']=='number':
            span = field['maximum']-field['minimum']
            if not span: continue
            distances[k] = ((subset[k]-float(v)).abs()/span).clip(0,1)
        else:
            distances[k] = (subset[k]!=v).astype(float).where(subset[k].notna())
    if not distances: return []
    dist = pd.DataFrame(distances,index=subset.index)
    # Missing reference values are penalized, not treated as matches.
    subset['_distance'] = dist.fillna(1).mean(axis=1)
    catalog = {}
    path = BASE/'data'/'admission_catalog.csv'
    if path.exists():
        for row in pd.read_csv(path).to_dict('records'):
            grade = row.get('acceptance_grade'); source=row.get('source'); year=row.get('year')
            if pd.notna(grade) and pd.notna(source) and pd.notna(year) and str(source).startswith('https://') and 0<=float(grade)<=100:
                catalog[row['university_major']] = (float(grade),str(source),str(year))
    ranked = []
    for major, rows in subset.groupby('university_major'):
        nearest = rows.nsmallest(10,'_distance')
        matches = dist.loc[nearest.index].fillna(1).mean().sort_values()
        keys = [k for k in matches.index if matches[k]<=0.15][:3]
        grade,source,year = catalog.get(major,(None,None,None))
        ranked.append((float(nearest['_distance'].mean()),str(major),dict(majorName=str(major),acceptanceGrade=grade,source=source,year=year,matchedFeatures=keys)))
    ranked.sort(key=lambda x:(x[0],x[1]))
    return [x[2] for x in ranked[:3]]

@app.post('/predict')
def single(body: Prediction):
    group = predict(body.model,pd.DataFrame([body.features]))[0]
    return {'model':body.model,'major_group':group,'explanation':explain_prediction(body.model,body.features,group),'specializations':rank_specializations(body.features,group)}

@app.post('/batch')
def batch(body: Batch):
    try: frame=pd.read_csv(StringIO(body.csv)) if body.csv is not None else data
    except Exception: raise HTTPException(400,'Invalid CSV')
    if not 0 < len(frame) <= 20000: raise HTTPException(400,'CSV must contain 1 to 20000 rows')
    labels=predict(body.model,frame)
    return {'model':body.model,'count':len(labels),'predictions':labels}
