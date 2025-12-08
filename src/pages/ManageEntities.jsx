import { useState } from 'react';
import { useData } from '../context/DataContext';

const createEmptyRoom = () => ({
  id: '',
  name: '',
  capacity: '',
  type: 'Classroom',
});

const ManageEntities = () => {
  const {
    rooms,
    subjects,
    timeSlots,
    batches,
    upsertEntity,
    deleteEntity,
    setRooms,
    setSubjects,
    setTimeSlots,
    subjectSchemes,
    addSubjectScheme,
    deleteSubjectScheme,
    getSchemesForSubject,
  } = useData();
  const [roomForm, setRoomForm] = useState(createEmptyRoom());
  const [subjectForm, setSubjectForm] = useState({ id: '', name: '', code: '' });
  const [slotForm, setSlotForm] = useState({ id: '', label: '', start: '', end: '' });
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [activeTab, setActiveTab] = useState('teaching');
  const [teachingSchemeForm, setTeachingSchemeForm] = useState({
    classType: 'Lecture',
    duration: '',
    lectureWeightage: '',
    practicalWeightage: '',
  });
  const [examinationSchemeForm, setExaminationSchemeForm] = useState({
    type: 'Internal',
    examName: '',
    weightage: '',
    maxMarks: '',
    passingMarks: '',
    gradeAllowed: false,
  });

  const handleRoomSubmit = (event) => {
    event.preventDefault();
    const payload = {
      ...roomForm,
      id: roomForm.id || `room-${Date.now()}`,
      capacity: Number(roomForm.capacity),
    };
    upsertEntity(setRooms, payload);
    setRoomForm(createEmptyRoom());
  };

  return (
    <div className="grid gap-lg">
      <section className="card">
        <div className="section-header">
          <h2>Rooms</h2>
          <p>Manage classroom and lab capacity</p>
        </div>
        <form className="inline-form" onSubmit={handleRoomSubmit}>
          <input
            placeholder="Room name"
            value={roomForm.name}
            onChange={(event) => setRoomForm({ ...roomForm, name: event.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Capacity"
            value={roomForm.capacity}
            onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })}
            required
          />
          <select value={roomForm.type} onChange={(event) => setRoomForm({ ...roomForm, type: event.target.value })}>
            <option>Classroom</option>
            <option>Lab</option>
          </select>
          <button className="btn primary">Save</button>
        </form>
        <div className="table">
          <div className="table-header">
            <span>Room</span>
            <span>Type</span>
            <span>Capacity</span>
            <span />
          </div>
          {rooms.map((room) => (
            <div key={room.id} className="table-row">
              <span>{room.name}</span>
              <span>{room.type}</span>
              <span>{room.capacity}</span>
              <button type="button" className="btn text" onClick={() => deleteEntity(setRooms, room.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Subjects</h2>
          <p>Track courses mapped to programmes</p>
        </div>
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            upsertEntity(setSubjects, {
              ...subjectForm,
              id: subjectForm.id || `sub-${Date.now()}`,
            });
            setSubjectForm({ id: '', name: '', code: '' });
          }}
        >
          <input
            placeholder="Subject name"
            value={subjectForm.name}
            onChange={(event) => setSubjectForm({ ...subjectForm, name: event.target.value })}
            required
          />
          <input
            placeholder="Code"
            value={subjectForm.code}
            onChange={(event) => setSubjectForm({ ...subjectForm, code: event.target.value })}
            required
          />
          <button className="btn primary">Save</button>
        </form>
        <div className="table">
          <div className="table-header">
            <span>Name</span>
            <span>Code</span>
            <span>Semester</span>
            <span />
          </div>
          {subjects.map((subject) => {
            const schemes = getSchemesForSubject(subject.id);
            const teachingSchemes = schemes.filter((s) => s.type === 'teaching');
            const examinationSchemes = schemes.filter((s) => s.type === 'examination');
            return (
              <div key={subject.id} className="table-row subject-row">
                <span 
                  className="subject-clickable"
                  onClick={() => setSelectedSubject(subject)}
                >
                  {subject.name}
                </span>
                <span>{subject.code}</span>
                <span>
                  <span className="scheme-badge teaching">{teachingSchemes.length} Teaching</span>
                  <span className="scheme-badge examination">{examinationSchemes.length} Exam</span>
                </span>
                <button type="button" className="btn text" onClick={() => deleteEntity(setSubjects, subject.id)}>
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Time Slots</h2>
          <p>Standard slots for weekly timetable</p>
        </div>
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            upsertEntity(setTimeSlots, {
              ...slotForm,
              id: slotForm.id || `slot-${Date.now()}`,
              label: `${slotForm.start} - ${slotForm.end}`,
            });
            setSlotForm({ id: '', label: '', start: '', end: '' });
          }}
        >
          <input
            type="time"
            value={slotForm.start}
            onChange={(event) => setSlotForm({ ...slotForm, start: event.target.value })}
            required
          />
          <input
            type="time"
            value={slotForm.end}
            onChange={(event) => setSlotForm({ ...slotForm, end: event.target.value })}
            required
          />
          <button className="btn primary">Save</button>
        </form>
        <div className="table">
          <div className="table-header">
            <span>Label</span>
            <span>Start</span>
            <span>End</span>
          </div>
          {timeSlots.map((slot) => (
            <div key={slot.id} className="table-row">
              <span>{slot.label}</span>
              <span>{slot.start}</span>
              <span>{slot.end}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Batches</h2>
          <p>Overview of cohorts and strength</p>
        </div>
        <div className="table">
          <div className="table-header">
            <span>Batch</span>
            <span>Department</span>
            <span>Size</span>
          </div>
          {batches.map((batch) => (
            <div key={batch.id} className="table-row">
              <span>{batch.name}</span>
              <span>{batch.departmentId.toUpperCase()}</span>
              <span>{batch.size}</span>
            </div>
          ))}
        </div>
      </section>

      {selectedSubject && (
        <div className="drawer">
          <div className="drawer-content scheme-drawer">
            <div className="drawer-header">
              <div>
                <h3>{selectedSubject.name}</h3>
                <p className="drawer-subtitle">{selectedSubject.code}</p>
              </div>
              <button className="btn text" type="button" onClick={() => {
                setSelectedSubject(null);
                setActiveTab('teaching');
                setTeachingSchemeForm({
                  classType: 'Lecture',
                  duration: '',
                  lectureWeightage: '',
                  practicalWeightage: '',
                });
                setExaminationSchemeForm({
                  type: 'Internal',
                  examName: '',
                  weightage: '',
                  maxMarks: '',
                  passingMarks: '',
                  gradeAllowed: false,
                });
              }}>
                ✕ Close
              </button>
            </div>

            <div className="scheme-tabs">
              <button
                type="button"
                className={`scheme-tab${activeTab === 'teaching' ? ' active' : ''}`}
                onClick={() => setActiveTab('teaching')}
              >
                Teaching Scheme
              </button>
              <button
                type="button"
                className={`scheme-tab${activeTab === 'examination' ? ' active' : ''}`}
                onClick={() => setActiveTab('examination')}
              >
                Examination Scheme
              </button>
            </div>

            {activeTab === 'teaching' && (
              <div className="scheme-content">
                <div className="scheme-form-section">
                  <h4>Add Teaching Scheme</h4>
                  <form
                    className="scheme-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const totalWeightage = Number(teachingSchemeForm.lectureWeightage || 0) + 
                                           Number(teachingSchemeForm.practicalWeightage || 0);
                      if (totalWeightage !== 100) {
                        alert('Total weightage must equal 100%');
                        return;
                      }
                      addSubjectScheme({
                        subjectId: selectedSubject.id,
                        type: 'teaching',
                        classType: teachingSchemeForm.classType,
                        duration: Number(teachingSchemeForm.duration),
                        lectureWeightage: Number(teachingSchemeForm.lectureWeightage),
                        practicalWeightage: Number(teachingSchemeForm.practicalWeightage),
                      });
                      setTeachingSchemeForm({
                        classType: 'Lecture',
                        duration: '',
                        lectureWeightage: '',
                        practicalWeightage: '',
                      });
                    }}
                  >
                    <label>
                      Class Type
                      <select
                        value={teachingSchemeForm.classType}
                        onChange={(e) => setTeachingSchemeForm({ ...teachingSchemeForm, classType: e.target.value })}
                        required
                      >
                        <option>Lecture</option>
                        <option>Tutorial</option>
                        <option>Practical</option>
                        <option>Lab</option>
                        <option>Seminar</option>
                      </select>
                    </label>
                    <label>
                      Duration (Hours per Week)
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={teachingSchemeForm.duration}
                        onChange={(e) => setTeachingSchemeForm({ ...teachingSchemeForm, duration: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Lecture Weightage (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={teachingSchemeForm.lectureWeightage}
                        onChange={(e) => setTeachingSchemeForm({ ...teachingSchemeForm, lectureWeightage: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Practical Weightage (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={teachingSchemeForm.practicalWeightage}
                        onChange={(e) => setTeachingSchemeForm({ ...teachingSchemeForm, practicalWeightage: e.target.value })}
                        required
                      />
                    </label>
                    <div className="scheme-form-actions">
                      <button type="submit" className="btn primary">Add Scheme</button>
                    </div>
                  </form>
                </div>

                <div className="scheme-list-section">
                  <h4>Existing Teaching Schemes</h4>
                  {getSchemesForSubject(selectedSubject.id)
                    .filter((s) => s.type === 'teaching')
                    .map((scheme) => (
                      <div key={scheme.id} className="scheme-item">
                        <div className="scheme-item-header">
                          <div>
                            <span className="scheme-item-title">{scheme.classType}</span>
                            <span className="scheme-item-meta">{scheme.duration} hrs/week</span>
                          </div>
                          <button
                            type="button"
                            className="btn text danger"
                            onClick={() => deleteSubjectScheme(scheme.id)}
                          >
                            Delete
                          </button>
                        </div>
                        <div className="scheme-item-details">
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Lecture:</span>
                            <span className="scheme-detail-value">{scheme.lectureWeightage}%</span>
                          </div>
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Practical:</span>
                            <span className="scheme-detail-value">{scheme.practicalWeightage}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  {getSchemesForSubject(selectedSubject.id).filter((s) => s.type === 'teaching').length === 0 && (
                    <p className="scheme-empty">No teaching schemes added yet.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'examination' && (
              <div className="scheme-content">
                <div className="scheme-form-section">
                  <h4>Add Examination Scheme</h4>
                  <form
                    className="scheme-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (Number(examinationSchemeForm.passingMarks) > Number(examinationSchemeForm.maxMarks)) {
                        alert('Passing marks cannot exceed maximum marks');
                        return;
                      }
                      addSubjectScheme({
                        subjectId: selectedSubject.id,
                        type: 'examination',
                        examType: examinationSchemeForm.type,
                        examName: examinationSchemeForm.examName,
                        weightage: Number(examinationSchemeForm.weightage),
                        maxMarks: Number(examinationSchemeForm.maxMarks),
                        passingMarks: Number(examinationSchemeForm.passingMarks),
                        gradeAllowed: examinationSchemeForm.gradeAllowed,
                      });
                      setExaminationSchemeForm({
                        type: 'Internal',
                        examName: '',
                        weightage: '',
                        maxMarks: '',
                        passingMarks: '',
                        gradeAllowed: false,
                      });
                    }}
                  >
                    <label>
                      Exam Type
                      <select
                        value={examinationSchemeForm.type}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, type: e.target.value })}
                        required
                      >
                        <option>Internal</option>
                        <option>External</option>
                      </select>
                    </label>
                    <label>
                      Exam Name
                      <input
                        type="text"
                        placeholder="e.g., Sessional 1, Mid-term, Final"
                        value={examinationSchemeForm.examName}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, examName: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Weightage (Final Marks %)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={examinationSchemeForm.weightage}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, weightage: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Maximum Marks
                      <input
                        type="number"
                        min="0"
                        value={examinationSchemeForm.maxMarks}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, maxMarks: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Passing Marks
                      <input
                        type="number"
                        min="0"
                        value={examinationSchemeForm.passingMarks}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, passingMarks: e.target.value })}
                        required
                      />
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={examinationSchemeForm.gradeAllowed}
                        onChange={(e) => setExaminationSchemeForm({ ...examinationSchemeForm, gradeAllowed: e.target.checked })}
                      />
                      <span>Grade Allowed</span>
                    </label>
                    <div className="scheme-form-actions">
                      <button type="submit" className="btn primary">Add Scheme</button>
                    </div>
                  </form>
                </div>

                <div className="scheme-list-section">
                  <h4>Existing Examination Schemes</h4>
                  {getSchemesForSubject(selectedSubject.id)
                    .filter((s) => s.type === 'examination')
                    .map((scheme) => (
                      <div key={scheme.id} className="scheme-item">
                        <div className="scheme-item-header">
                          <div>
                            <span className="scheme-item-title">{scheme.examName}</span>
                            <span className="scheme-item-meta">{scheme.examType}</span>
                          </div>
                          <button
                            type="button"
                            className="btn text danger"
                            onClick={() => deleteSubjectScheme(scheme.id)}
                          >
                            Delete
                          </button>
                        </div>
                        <div className="scheme-item-details">
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Weightage:</span>
                            <span className="scheme-detail-value">{scheme.weightage}%</span>
                          </div>
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Max Marks:</span>
                            <span className="scheme-detail-value">{scheme.maxMarks}</span>
                          </div>
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Passing:</span>
                            <span className="scheme-detail-value">{scheme.passingMarks}</span>
                          </div>
                          <div className="scheme-detail">
                            <span className="scheme-detail-label">Grade Allowed:</span>
                            <span className="scheme-detail-value">{scheme.gradeAllowed ? 'Yes' : 'No'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  {getSchemesForSubject(selectedSubject.id).filter((s) => s.type === 'examination').length === 0 && (
                    <p className="scheme-empty">No examination schemes added yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageEntities;

