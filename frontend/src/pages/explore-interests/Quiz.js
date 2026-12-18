import { API_BASE_URL } from '../../apiConfig';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {labels, options, visible, common} from './mlQuestions';
function Quiz(){
 const navigate=useNavigate();
 const [schema,setSchema]=useState(null),[currentIndex,setCurrentIndex]=useState(0),[answers,setAnswers]=useState({}),[model,setModel]=useState('svm'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{fetch(API_BASE_URL + '/ml/schema').then(async r=>{if(!r.ok)throw Error('ML schema HTTP '+r.status);return r.json();}).then(setSchema).catch(e=>setError(e.message));},[]);
 if(!schema)return <div className="container py-5">{error||'جاري تحميل الأسئلة...'} {error&&<button className="btn btn-primary" onClick={()=>window.location.reload()}>إعادة المحاولة</button>}</div>;
 const questions=schema.features.filter(f=>visible(f,answers));
 const currentQuestion=questions[currentIndex];
 const key=currentQuestion.name, selectedAnswer=answers[key], isLast=currentIndex===questions.length-1, progress=(currentIndex+1)/questions.length*100;
 const numericGrade=key==='tawjihi_average';
 const gradeRange=key.endsWith('_grade');
 const gradeChoices=gradeRange?[[95,101],[90,95],[80,90],[70,80],[60,70],[50,60],[0,50]].map(([lo,hi])=>{
   const a=Math.max(lo,currentQuestion.minimum), b=Math.min(hi,currentQuestion.maximum);
   if(a>b || a>=hi)return null;
   let v=(a+b)/2;
   if(currentQuestion.integer)v=Math.max(Math.ceil(a),Math.min(Math.floor(b),Math.ceil(hi)-1,Math.round(v)));
   if(v<a||v>b||v>=hi)return null;
   return {optionID:v,optionText: `${lo} - ${hi===101?'100':(hi-1)}${currentQuestion.integer||hi===101?'':' (أقل من '+hi+')'}`};
 }).filter(Boolean):[];
 const answered=selectedAnswer===null?currentQuestion.nullable:selectedAnswer!==undefined&&(typeof selectedAnswer!=='number'||(Number.isFinite(selectedAnswer)&&selectedAnswer>=currentQuestion.minimum&&selectedAnswer<=currentQuestion.maximum));
 const questionText=key.startsWith('interest_')?'ما مدى اهتمامك بـ '+labels[key]+'؟':key.startsWith('hobby_')?'ما مدى حبك لـ '+labels[key]+'؟':labels[key]||key;
 const choices=gradeRange?[...gradeChoices,...(currentQuestion.nullable?[{optionID:null,optionText:'العلامة غير متوفرة'}]:[])]:numericGrade?[]:currentQuestion.type==='category'?currentQuestion.options.map(v=>({optionID:v,optionText:options[v]||v})):Array.from({length:currentQuestion.maximum-currentQuestion.minimum+1},(_,i)=>{const v=i+currentQuestion.minimum;return {optionID:v,optionText:currentQuestion.maximum===1?(v?'نعم':'لا'):(['','منخفض جداً','منخفض','متوسط','مرتفع','مرتفع جداً'][v]||String(v))};});
 function handleSelect(v){if(busy)return;setAnswers(old=>{const next={...old,[key]:v};if(key==='tawjihi_branch'&&v!==old[key])Object.keys(next).filter(k=>k.endsWith('_grade')&&!common.includes(k)).forEach(k=>delete next[k]);return next;});}
 const handleNext=()=>setCurrentIndex(i=>i+1),handlePrev=()=>setCurrentIndex(i=>i-1);
 async function handleSubmit(){const token=localStorage.getItem('token');if(!token){navigate('/login');return;}if(questions.some(f=>answers[f.name]===undefined)){setError('أكملي جميع الأسئلة');return;}setBusy(true);setError('');try{const features=Object.fromEntries(schema.features.map(f=>[f.name,visible(f,answers)?answers[f.name]??null:null]));const r=await fetch(API_BASE_URL + '/submissions/ml',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({model,features})});const d=await r.json();if(!r.ok)throw Error(d.message||'HTTP '+r.status);navigate('/suggestions',{state:{recommendations:d.recommendations}});}catch(e){setError(e.message);}finally{setBusy(false);}}
  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center"
      style={{ direction: 'rtl' }}
    >
      <div className="card shadow-lg p-4" style={{ maxWidth: '650px', width: '100%', borderRadius: '16px' }}>

        <div className="mb-3"><label>النموذج المستخدم</label><select className="form-select" value={model} disabled={busy} onChange={e=>setModel(e.target.value)}>{schema.models.map(m=><option key={m}>{m}</option>)}</select></div>
        {error&&<div className="alert alert-danger">{error}</div>}
        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <small className="text-muted">
              السؤال {currentIndex + 1} من {questions.length}
            </small>

            <small className="text-muted fw-bold">
              {Math.round(progress)}%
            </small>
          </div>

          <div className="progress" style={{ height: '8px', borderRadius: '10px' }}>
            <div
              className="progress-bar"
              style={{
                width: `${progress}%`,
                backgroundColor: '#4f46e5',
                borderRadius: '10px',
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        <h5 className="fw-bold mb-4 text-dark">
          {questionText}
        </h5>

        <div className="d-flex flex-column gap-2 mb-4">
          {numericGrade && <><input className="form-control" type="number" min={currentQuestion.minimum} max={currentQuestion.maximum} step="any" value={selectedAnswer ?? ''} onChange={e=>handleSelect(e.target.value===''?undefined:Number(e.target.value))}/>{currentQuestion.nullable&&<button className="btn btn-outline-secondary" onClick={()=>handleSelect(null)}>العلامة غير متوفرة</button>}{selectedAnswer===null&&<small>تم اختيار: العلامة غير متوفرة</small>}</>}
          {choices?.map((option, index) => {
            const isSelected = selectedAnswer === option.optionID;

            return (
              <div
                key={option.optionID}
                onClick={() => handleSelect(option.optionID)}
                className="d-flex align-items-center p-3 rounded-3"
                style={{
                  border: isSelected ? '2px solid #4f46e5' : '2px solid #e2e8f0',
                  backgroundColor: isSelected ? '#eef2ff' : 'white',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <span
                  className="me-3 fw-bold d-flex align-items-center justify-content-center rounded-circle"
                  style={{
                    width: '32px',
                    height: '32px',
                    minWidth: '32px',
                    backgroundColor: isSelected ? '#4f46e5' : '#e2e8f0',
                    color: isSelected ? 'white' : '#555',
                    fontSize: '14px',
                  }}
                >
                  {String.fromCharCode(65 + index)}
                </span>

                <span style={{ color: '#1e293b' }}>
                  {option.optionText}
                </span>
              </div>
            );
          })}
        </div>

        <div className="d-flex justify-content-between">
          <button
            className="btn btn-outline-secondary px-4"
            onClick={handlePrev}
            disabled={currentIndex === 0 || busy}
            style={{ borderRadius: '10px' }}
          >
            السابق
          </button>

          {isLast ? (
            <button
              className="btn px-4 text-white"
              onClick={handleSubmit}
              disabled={!answered || busy}
              style={{ backgroundColor: '#4f46e5', borderRadius: '10px' }}
            >
              {busy ? "جاري التحليل..." : "إرسال الإجابات"}
            </button>
          ) : (
            <button
              className="btn px-4 text-white"
              onClick={handleNext}
              disabled={!answered || busy}
              style={{ backgroundColor: '#4f46e5', borderRadius: '10px' }}
            >
              التالي ←
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default Quiz;
