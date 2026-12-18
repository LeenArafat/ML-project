const db = require('../models');

const findStudent = async (req, res) => {
  try {
    const students = await db.student.findByPk(req.params.studentID, { attributes: ['name', 'email'] });
    res.json(students);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const createStudent = async (req, res) => {
  try {
    const newStudent = await db.student.create({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      tawjihiGrade: req.body.tawjihiGrade,
      studyTrack: req.body.studyTrack
    });

    res.status(201).json(newStudent);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const updateStudent = async (req, res) => {
  try {
    const { studentID } = req.params;

    const [updated] = await db.student.update(
      {
        name: req.body.name,
        email: req.body.email,
        password: req.body.password,
        tawjihiGrade: req.body.tawjihiGrade,
        studyTrack: req.body.studyTrack
      },
      { where: { studentID: studentID } }
    );
    if (updated) {
      const updatedStudent = await db.student.findByPk(studentID);
      return res.json(updatedStudent);
    }
    return res.status(404).json({ message: "Student not found" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const deleteStudent = async (req, res) => {
  try {
    const { studentID } = req.params;
    const deleted = await db.student.destroy({ where: { studentID: studentID } });
    if (deleted) { return res.json({ message: "Student deleted successfully" }); }
    return res.status(404).json({ message: "Student not found" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const getSavedMajors = async (req, res) => {
  try {
    const studentID = req.user.studentID;

    const student = await db.student.findOne({
      where: { studentID },
      include: [
        { model: db.major, through: { attributes: [] } }
      ]
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    return res.json({ savedMajors: student.majors || [] });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Server error' });
  }
};

const addToSavedMajors = async (req, res) => {
  try {
    const studentID = req.user.studentID;
    const { majorID } = req.body;

    if (!majorID) {
      return res.status(400).json({ error: 'majorID is required' });
    }

    const major = await db.major.findByPk(majorID);
    if (!major) {
      return res.status(404).json({ error: 'Major not found' });
    }

    const [record, created] = await db.studentMajor.findOrCreate({
      where: { studentID, majorID },
      defaults: { studentID, majorID }
    });

    if (!created) {
      return res.status(409).json({ message: 'Already saved' });
    }

    return res.status(201).json({
      message: 'Major saved successfully',
      record
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Server error' });
  }
};

const removeFromSavedMajors = async (req, res) => {
  try {
    const studentID = req.user.studentID;
    const { majorID } = req.body;

    if (!majorID) {
      return res.status(400).json({ error: 'majorID is required' });
    }

    const deleted = await db.studentMajor.destroy({
      where: { studentID, majorID }
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Association not found' });
    }

    return res.json({ message: 'Major removed successfully' });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Server error' });
  }
};

module.exports = {
  getSavedMajors, deleteStudent, updateStudent, createStudent, findStudent, addToSavedMajors, removeFromSavedMajors
};