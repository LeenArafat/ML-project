const express = require('express');
const router = express.Router();
const controller = require('../controllers/submissionController');
const {verifyToken} = require('../controllers/authController');
const {recommendMajors} = require('../controllers/aiController');
function owner(req,res,next){if(req.user.role!=='student'||String(req.user.studentID)!==req.params.studentID)return res.sendStatus(403);next();}
router.post('/ml',verifyToken,recommendMajors);
router.get('/student/:studentID/latest',verifyToken,owner,controller.getLatestSubmission);
router.get('/student/:studentID',verifyToken,owner,controller.getStudentSubmissions);
router.post('/:submissionID/analyze',(req,res)=>res.status(410).json({message:'Use /submissions/ml'}));
module.exports=router;
