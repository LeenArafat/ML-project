import { API_BASE_URL } from '../../apiConfig';
import React, { useEffect, useState } from 'react';
import "./SuggestMajors.css";
import heroBg from "../../background-img/img3.png";
import img1 from "./imges/img2.png";
import { Link, useLocation } from "react-router-dom";
import {labels as mlLabels, displayValue} from "../explore-interests/mlQuestions";
import "./MLResults.css";

function MLResultCard({major, catalog, savedMajors, onToggle, pending, messages, studentID, catalogError, savedReady}) {
  const factors = major.explanation || [];
  const majors = major.specializations || [];
  return (
    <article className="mlr-result" dir="rtl">
      <header className="mlr-hero">
        <div className="mlr-top"><span>نتيجة تحليل ميولك الأكاديمية</span><span className="mlr-model">{String(major.model || 'ML').toUpperCase()}</span></div>
        <h2>{major.majorName}</h2>
        <p>المجموعة الأكاديمية التي توقعها النموذج بناءً على إجاباتك</p>
      </header>
      <section className="mlr-section">
        <h3>لماذا ظهرت لك هذه النتيجة؟</h3>
        <p className="mlr-muted">العوامل التي ظهر تأثيرها عند اختبار تغيير إجابة واحدة في كل مرة.</p>
        {factors.length ? <div className="mlr-factors">{factors.map(item => (
          <div className="mlr-factor" key={item.feature}>
            <span className="mlr-factor-label">{mlLabels[item.feature] || item.feature}</span>
            <strong>{displayValue(item.feature,item.value)}</strong>
            <span className="mlr-effect">{item.changed ? 'تغيّرت المجموعة عند اختبار قيمة بديلة' : 'انخفضت درجة المجموعة عند اختبار قيمة بديلة'}</span>
          </div>
        ))}</div> : <p className="mlr-muted">لم يظهر عامل منفرد داعم بوضوح في اختبار التغيير.</p>}
        <p className="mlr-note">هذا تفسير تقريبي لسلوك النموذج، وليس إثباتاً للسببية.</p>
      </section>
      <section className="mlr-section">
        <h3>التخصصات المقترحة لك</h3>
        <p className="mlr-muted">ترتيب استرشادي حسب التشابه مع ملفات طلاب اصطناعيين داخل المجموعة المتوقعة.</p>
        {majors.length ? <div className="mlr-majors">{majors.map((item,i)=>{
          const normalizeName = value => String(value ?? '').normalize('NFC').replace(/[\u200e\u200f\u061c\ufeff]/g, '').replace(/\s+/g, ' ').trim();
          const exact = catalog.find(m => m.majorName === item.majorName);
          const matches = catalog.filter(m => normalizeName(m.majorName) === normalizeName(item.majorName));
          const dbMajor = exact || (matches.length === 1 ? matches[0] : undefined);
          const id = dbMajor?.majorID;
          const saved = savedMajors.includes(id);
          return <article className={`mlr-major${id ? " mlr-card-clickable" : ""}`} key={item.majorName}>
            <div className="mlr-major-head"><span className="mlr-rank">{String(i+1).padStart(2,'0')}</span><div><span className="mlr-kicker">الترشيح {['الأول','الثاني','الثالث'][i] || i+1}</span><h4>{id ? <Link to={`/majors/${id}`}>{item.majorName}</Link> : item.majorName}</h4></div></div>
            <div className="mlr-admission"><span>معدل القبول</span><strong>{item.acceptanceGrade == null ? 'غير موثق حالياً' : item.acceptanceGrade+'%'}</strong></div>
            {item.source && <p className="mlr-note">المصدر: {item.source} — {item.year}</p>}
            {item.acceptanceGrade != null && major.mlFeatures?.tawjihi_average != null && <p className="mlr-note">{major.mlFeatures.tawjihi_average >= item.acceptanceGrade ? 'يحقق شرط المعدل فقط' : 'أقل من شرط المعدل'}</p>}
            {item.matchedFeatures?.length > 0 && <><h5>أوجه التشابه مع إجاباتك</h5><div className="mlr-tags">{item.matchedFeatures.map(k=><span key={k}>{mlLabels[k] || k}</span>)}</div></>}
            <div className="mlr-actions">
              {id ? <Link className="btn sm-btn sm-btn-primary text-white mlr-details-link" to={`/majors/${id}`}>عرض تفاصيل التخصص</Link> : <small>{catalogError ? 'تعذر تحميل دليل التخصصات' : (catalog.length ? 'لم يتم العثور على تخصص مطابق في الدليل' : 'جاري تحميل دليل التخصصات')}</small>}
              {id && <button type="button" className="btn mlr-save" disabled={!studentID || !savedReady || pending} onClick={()=>onToggle(id)}>{saved ? '♥ إزالة من المفضلة' : '♡ إضافة للمفضلة'}</button>}
              {messages[id] && <small role="status">{messages[id].text}</small>}
            </div>
          </article>;
        })}</div> : <p className="mlr-muted">لا توجد تخصصات فردية محفوظة لهذه النتيجة.</p>}
      </section>
      <footer className="mlr-disclaimer">{major.reason || 'توقع تجريبي مبني على بيانات اصطناعية.'} ترتيب التخصصات ليس توقعاً مباشراً للتخصص ولا ضماناً للقبول.</footer>
    </article>
  );
}


export default function SuggestMajors() {
  const location = useLocation();

  const [recommendations, setRecommendations] = useState(location.state?.recommendations || []);
  const [loading, setLoading] = useState(!location.state?.recommendations);

  const [savedMajors, setSavedMajors] = useState([]);
  const [saveMessages, setSaveMessages] = useState({});
  const [catalog, setCatalog] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [savedReady, setSavedReady] = useState(false);
  const [pending, setPending] = useState(false);


  const savedUser = JSON.parse(localStorage.getItem("user"));
  const studentID = savedUser?.studentID || savedUser?.id || savedUser?.userID;

  useEffect(() => {
    if (!location.state?.recommendations) {
      if (!studentID) {
        setLoading(false);
        return;
      }

      fetch(`${API_BASE_URL}/submissions/student/${studentID}/latest`, {headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data.aiResult)) {
            setRecommendations(data.aiResult);
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, []);

  useEffect(()=>{
    fetch(API_BASE_URL + '/majors').then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(!Array.isArray(d))throw Error();setCatalog(d);}).catch(()=>setCatalogError(true));
    if (studentID) {
      setSavedReady(false);

      fetch(`${API_BASE_URL}/students/${studentID}/saved-majors`, {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token")
        }
      })
        .then(r => {
          if (!r.ok) throw Error("Failed to load saved majors");
          return r.json();
        })
        .then(d => {
          if (!Array.isArray(d.savedMajors)) throw Error();
          setSavedMajors(d.savedMajors.map(m => m.majorID));
          setSavedReady(true);
        })
        .catch(() => setSavedReady(false));
    } else {
      setSavedReady(false);
    }
  },[studentID]);
  const toggleMajor = async (majorID)=>{
    if(pending || !studentID || !savedReady)return;
    setPending(true);
    const removing=savedMajors.includes(majorID);
    try{
      const res=await fetch(`${API_BASE_URL}/students/${studentID}/${removing?'remove-saved-major':'add-saved-major'}`,{method:removing?'DELETE':'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('token')},body:JSON.stringify({studentID,majorID})});
      if(!res.ok && !(removing?res.status===404:res.status===409))throw Error();
      setSavedMajors(prev=>removing?prev.filter(x=>x!==majorID):[...new Set([...prev,majorID])]);
      setSaveMessages(prev=>({...prev,[majorID]:{text:removing?'تمت الإزالة من المفضلة':'تم الحفظ في المفضلة',type:'success'}}));
    }catch(e){setSaveMessages(prev=>({...prev,[majorID]:{text:'تعذر تحديث المفضلة',type:'error'}}));}finally{setPending(false);}
  };

  const handleSaveMajor = (majorID) => {
    toggleMajor(majorID);
  };


  if (loading) return <p className="text-center mt-5">جاري التحميل...</p>;

  return (
    <div dir="rtl" className="sm-wrapper">

      <section className="sm-hero text-center py-5 px-4" style={{
        backgroundImage: `url(${heroBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}>
        <h1 className="sm-hero-title mb-2">أفضل تخصصات تناسب شخصيتك</h1>
        <div className="sm-gold-divider mx-auto mb-3" />
        <p className="sm-subtitle mb-5">
          تحليل ميولك ومهاراتك · اقتراح التخصصات المناسبة لك
        </p>

        <div className="sm-feature-card mx-auto p-4">
          <div className="d-flex align-items-center gap-4">
            <div className="flex-grow-1 text-end">
              <h5 className="sm-feature-title mb-3">التخصصات المناسبة</h5>
              <ul className="list-unstyled sm-feature-list mb-0">
                <li>◆ حل مناسب لمهاراتك وميولك المستقبلية.</li>
                <li>◆ يساعدك في اختيار مسارك المهني.</li>
              </ul>
            </div>
            <div className="sm-feature-icon flex-shrink-0">
              <img src={img1} alt="" style={{ height: "162px" }} />
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="text-center mb-5">
          <h2 className="sm-section-title mb-2">
            التخصصات التي تناسب شخصيتك:
          </h2>
          <div className="sm-gold-divider mx-auto" />
        </div>

        {recommendations.length === 0 ? (
          <p className="text-center">لا توجد توصيات، يرجى إعادة الاختبار.</p>
        ) : (
          <div className="row g-4 justify-content-center">
            {recommendations.map((major, index) => (
              major.isML ? <div className="col-12" key={index}><MLResultCard major={major} catalog={catalog} savedMajors={savedMajors} onToggle={toggleMajor} pending={pending} messages={saveMessages} studentID={studentID} catalogError={catalogError} savedReady={savedReady}/></div> :
              <div className="col-md-4" key={index}>
                <div className="card sm-card h-100 text-center position-relative">
                  {major.isML ? <span className="sm-badge">{major.model}</span> : <>معدل القبول <span className="sm-badge">{major.acceptanceGrade}%</span></>}

                  <div className="sm-card-topline" />

                  <div className="d-flex flex-column align-items-center p-4 pt-5">

                    <h5 className="sm-card-title mb-2">
                      {major.majorName}
                    </h5>

                    <p className="sm-card-desc mb-3">
                      {major.reason}
                    </p>


                    {/* زر عرض التفاصيل */}
                    {major.isML ? null : major.isExternal ? (
                      <a href={major.link} target="_blank" rel="noreferrer" className="btn btn-primary sm-btn sm-btn-primary w-100 mt-2">
                        زيارة موقع الكلية
                      </a>
                    ) : (
                      <Link to={`/majors/${major.majorID}`} className="btn btn-primary sm-btn sm-btn-primary w-100 mt-2" > عرض تفاصيل التخصص </Link>
                    )}

                    {/* إخفاء زر المفضلة لكلية هشام */}
                    {!major.isML && !major.isExternal && (
                      <button
                        className="btn btn-primary sm-btn sm-btn-primary w-100 mt-2"
                        onClick={() => handleSaveMajor(major.majorID)}
                        disabled={
                          !studentID ||
                          !savedReady ||
                          pending ||
                          savedMajors.includes(major.majorID)
                        }
                      >
                        {savedMajors.includes(major.majorID)
                          ? "تم الحفظ"
                          : "إضافة للمفضلة"}
                      </button>
                    )}

                    {saveMessages[major.majorID] && (
                      <small className={`d-block mt-2 text-center ${saveMessages[major.majorID].type === "success" ? "sm-save-success" : "sm-save-error"}`} >
                        {saveMessages[major.majorID].text}
                      </small>
                    )}

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}