const db = require('../models');
const base = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
async function recommendMajors(req,res) {
  if (req.user.role !== 'student' || !req.user.studentID) return res.sendStatus(403);
  const {model='svm',features} = req.body;
  if (!features || typeof features !== 'object' || Array.isArray(features)) return res.status(400).json({message:'Features required'});
  try {
    const upstream = await fetch(base+'/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,features}),signal:AbortSignal.timeout(60000)});
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({message:typeof data.detail==='string'?data.detail:JSON.stringify(data.detail)});
    const recommendations = [{majorName:data.major_group, model:data.model, isML:true, mlFeatures:features, explanation:data.explanation || [], specializations:data.specializations || [], reason:'توقع تجريبي من نموذج تعلم آلي مدرب على بيانات اصطناعية، وليس قرار قبول جامعي.'}];
    const submission = await db.submission.create({studentID:req.user.studentID,status:'completed',aiResult:recommendations});
    return res.status(201).json({submissionID:submission.submissionID,recommendations});
  } catch(e) { console.error('ML submission:',e.message); return res.status(500).json({message:'تعذر تنفيذ التوقع أو حفظ المحاولة. راجع سجل الخادم.'}); }
}
module.exports={recommendMajors};
