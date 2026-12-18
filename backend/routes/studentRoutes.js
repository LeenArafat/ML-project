const express = require('express');
const router = express.Router();

const studentController = require('../controllers/studentController');
const authController = require('../controllers/authController');

// Protected saved majors routes
router.get(
    '/:studentID/saved-majors',
    authController.verifyToken,
    authController.accessStudent,
    studentController.getSavedMajors
);

router.post(
    '/:studentID/add-saved-major',
    authController.verifyToken,
    authController.accessStudent,
    studentController.addToSavedMajors
);

router.delete(
    '/:studentID/remove-saved-major',
    authController.verifyToken,
    authController.accessStudent,
    studentController.removeFromSavedMajors
);

// Existing student routes
router.get('/:studentID', studentController.findStudent);
router.post('/', studentController.createStudent);
router.put('/:studentID', studentController.updateStudent);
router.delete('/:studentID', studentController.deleteStudent);

module.exports = router;