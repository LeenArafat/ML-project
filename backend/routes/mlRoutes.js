const express = require('express');
const router = express.Router();
const base = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
router.use(express.json({limit:'15mb'}));
router.all(/.*/, async (req,res) => {
  const path = req.path;
  const allowed = req.method === 'GET' ? /^\/(health|schema|metrics|results\/[a-zA-Z0-9_]+\.png)$/ : /^\/(predict|batch)$/;
  if (!allowed.test(path) || !['GET','POST'].includes(req.method)) return res.sendStatus(404);
  try {
    const response = await fetch(base + path, {method:req.method, ...(req.method==='POST' ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(req.body)} : {}), signal:AbortSignal.timeout(180000)});
    res.status(response.status).set('Content-Type',response.headers.get('content-type') || 'application/json').send(Buffer.from(await response.arrayBuffer()));
  } catch(e) { res.status(502).json({detail:'ML service unavailable: '+e.message}); }
});
module.exports=router;
