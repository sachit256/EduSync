import { useState } from 'react';
import { useData } from '../context/DataContext';
import {
  HiOfficeBuilding,
  HiBookOpen,
  HiClock,
  HiUserGroup,
  HiPlus,
  HiTrash,
  HiX,
  HiAcademicCap,
  HiCheckCircle,
  HiPencil,
  HiDocumentText,
  HiClipboardList
} from 'react-icons/hi';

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
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [showSlotForm, setShowSlotForm] = useState(false);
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
    setShowRoomForm(false);
  };

  return (
    <div className="manage-screen">
      <div className="manage-header">
        <div>
          <h1 className="manage-title">Manage Entities</h1>
          <p className="manage-subtitle">Configure rooms, subjects, time slots, and batches</p>
        </div>
      </div>

      <div className="manage-grid">
        {/* Rooms Section */}
        <div className="manage-card">
          <div className="manage-card-header">
            <div className="manage-card-icon rooms">
              <HiOfficeBuilding />
            </div>
            <div>
              <h2 className="manage-card-title">Rooms</h2>
              <p className="manage-card-subtitle">{rooms.length} rooms configured</p>
            </div>
          </div>
          
          {!showRoomForm ? (
            <button 
              className="manage-add-btn"
              onClick={() => setShowRoomForm(true)}
            >
              <HiPlus />
              <span>Add Room</span>
            </button>
          ) : (
            <form className="manage-form" onSubmit={handleRoomSubmit}>
              <div className="manage-form-row">
                <label>
                  <span>Room Name</span>
                  <input
                    placeholder="e.g., Room 101"
                    value={roomForm.name}
                    onChange={(event) => setRoomForm({ ...roomForm, name: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>Capacity</span>
                  <input
                    type="number"
                    placeholder="40"
                    value={roomForm.capacity}
                    onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="manage-form-row">
                <label>
                  <span>Type</span>
                  <select value={roomForm.type} onChange={(event) => setRoomForm({ ...roomForm, type: event.target.value })}>
                    <option>Classroom</option>
                    <option>Lab</option>
                    <option>Computer Lab</option>
                    <option>Seminar Hall</option>
                  </select>
                </label>
                <div className="manage-form-actions">
                  <button type="button" className="btn ghost" onClick={() => {
                    setShowRoomForm(false);
                    setRoomForm(createEmptyRoom());
                  }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn primary">
                    <HiCheckCircle />
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="manage-list">
            {rooms.map((room) => (
              <div key={room.id} className="manage-list-item">
                <div className="manage-list-content">
                  <div className="manage-list-icon">
                    <HiOfficeBuilding />
                  </div>
                  <div>
                    <div className="manage-list-title">{room.name}</div>
                    <div className="manage-list-meta">{room.type} • {room.capacity} seats</div>
                  </div>
                </div>
                <button 
                  type="button" 
                  className="manage-delete-btn"
                  onClick={() => deleteEntity(setRooms, room.id)}
                >
                  <HiTrash />
                </button>
              </div>
            ))}
            {rooms.length === 0 && (
              <div className="manage-empty">
                <HiOfficeBuilding />
                <p>No rooms added yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Subjects Section */}
        <div className="manage-card">
          <div className="manage-card-header">
            <div className="manage-card-icon subjects">
              <HiBookOpen />
            </div>
            <div>
              <h2 className="manage-card-title">Subjects</h2>
              <p className="manage-card-subtitle">{subjects.length} subjects configured</p>
            </div>
          </div>
          
          {!showSubjectForm ? (
            <button 
              className="manage-add-btn"
              onClick={() => setShowSubjectForm(true)}
            >
              <HiPlus />
              <span>Add Subject</span>
            </button>
          ) : (
            <form 
              className="manage-form"
              onSubmit={(event) => {
                event.preventDefault();
                upsertEntity(setSubjects, {
                  ...subjectForm,
                  id: subjectForm.id || `sub-${Date.now()}`,
                });
                setSubjectForm({ id: '', name: '', code: '' });
                setShowSubjectForm(false);
              }}
            >
              <div className="manage-form-row">
                <label>
                  <span>Subject Name</span>
                  <input
                    placeholder="e.g., Data Structures"
                    value={subjectForm.name}
                    onChange={(event) => setSubjectForm({ ...subjectForm, name: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>Code</span>
                  <input
                    placeholder="e.g., CS-101"
                    value={subjectForm.code}
                    onChange={(event) => setSubjectForm({ ...subjectForm, code: event.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="manage-form-actions">
                <button type="button" className="btn ghost" onClick={() => {
                  setShowSubjectForm(false);
                  setSubjectForm({ id: '', name: '', code: '' });
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  <HiCheckCircle />
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="manage-list">
            {subjects.map((subject) => {
              const schemes = getSchemesForSubject(subject.id);
              const teachingSchemes = schemes.filter((s) => s.type === 'teaching');
              const examinationSchemes = schemes.filter((s) => s.type === 'examination');
              return (
                <div key={subject.id} className="manage-list-item subject-item">
                  <div 
                    className="manage-list-content subject-clickable"
                    onClick={() => setSelectedSubject(subject)}
                  >
                    <div className="manage-list-icon">
                      <HiBookOpen />
                    </div>
                    <div className="manage-list-text">
                      <div className="manage-list-title">{subject.name}</div>
                      <div className="manage-list-meta">
                        <span className="subject-code">{subject.code}</span>
                        <span className="scheme-badge teaching">
                          <HiAcademicCap /> {teachingSchemes.length}
                        </span>
                        <span className="scheme-badge examination">
                          <HiDocumentText /> {examinationSchemes.length}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    className="manage-delete-btn"
                    onClick={() => deleteEntity(setSubjects, subject.id)}
                  >
                    <HiTrash />
                  </button>
                </div>
              );
            })}
            {subjects.length === 0 && (
              <div className="manage-empty">
                <HiBookOpen />
                <p>No subjects added yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Time Slots Section */}
        <div className="manage-card">
          <div className="manage-card-header">
            <div className="manage-card-icon slots">
              <HiClock />
            </div>
            <div>
              <h2 className="manage-card-title">Time Slots</h2>
              <p className="manage-card-subtitle">{timeSlots.length} slots configured</p>
            </div>
          </div>
          
          {!showSlotForm ? (
            <button 
              className="manage-add-btn"
              onClick={() => setShowSlotForm(true)}
            >
              <HiPlus />
              <span>Add Time Slot</span>
            </button>
          ) : (
            <form 
              className="manage-form"
              onSubmit={(event) => {
                event.preventDefault();
                upsertEntity(setTimeSlots, {
                  ...slotForm,
                  id: slotForm.id || `slot-${Date.now()}`,
                  label: `${slotForm.start} - ${slotForm.end}`,
                });
                setSlotForm({ id: '', label: '', start: '', end: '' });
                setShowSlotForm(false);
              }}
            >
              <div className="manage-form-row">
                <label>
                  <span>Start Time</span>
                  <input
                    type="time"
                    value={slotForm.start}
                    onChange={(event) => setSlotForm({ ...slotForm, start: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>End Time</span>
                  <input
                    type="time"
                    value={slotForm.end}
                    onChange={(event) => setSlotForm({ ...slotForm, end: event.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="manage-form-actions">
                <button type="button" className="btn ghost" onClick={() => {
                  setShowSlotForm(false);
                  setSlotForm({ id: '', label: '', start: '', end: '' });
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  <HiCheckCircle />
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="manage-list">
            {timeSlots.map((slot) => (
              <div key={slot.id} className="manage-list-item">
                <div className="manage-list-content">
                  <div className="manage-list-icon">
                    <HiClock />
                  </div>
                  <div>
                    <div className="manage-list-title">{slot.label}</div>
                    <div className="manage-list-meta">{slot.start} - {slot.end}</div>
                  </div>
                </div>
              </div>
            ))}
            {timeSlots.length === 0 && (
              <div className="manage-empty">
                <HiClock />
                <p>No time slots added yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Batches Section */}
        <div className="manage-card">
          <div className="manage-card-header">
            <div className="manage-card-icon batches">
              <HiUserGroup />
            </div>
            <div>
              <h2 className="manage-card-title">Batches</h2>
              <p className="manage-card-subtitle">{batches.length} batches configured</p>
            </div>
          </div>

          <div className="manage-list">
            {batches.map((batch) => (
              <div key={batch.id} className="manage-list-item">
                <div className="manage-list-content">
                  <div className="manage-list-icon">
                    <HiUserGroup />
                  </div>
                  <div>
                    <div className="manage-list-title">{batch.name}</div>
                    <div className="manage-list-meta">
                      {batch.departmentId.toUpperCase()} • {batch.size} students • Semester {batch.semester}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {batches.length === 0 && (
              <div className="manage-empty">
                <HiUserGroup />
                <p>No batches configured</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subject Scheme Drawer */}
      {selectedSubject && (
        <div className="drawer">
          <div className="drawer-content scheme-drawer">
            <div className="drawer-header">
              <div>
                <h3>{selectedSubject.name}</h3>
                <p className="drawer-subtitle">{selectedSubject.code}</p>
              </div>
              <button 
                className="btn text" 
                type="button" 
                onClick={() => {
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
                }}
              >
                <HiX />
                Close
              </button>
            </div>

            <div className="scheme-tabs">
              <button
                type="button"
                className={`scheme-tab${activeTab === 'teaching' ? ' active' : ''}`}
                onClick={() => setActiveTab('teaching')}
              >
                <HiAcademicCap />
                Teaching Scheme
              </button>
              <button
                type="button"
                className={`scheme-tab${activeTab === 'examination' ? ' active' : ''}`}
                onClick={() => setActiveTab('examination')}
              >
                <HiDocumentText />
                Examination Scheme
              </button>
            </div>

            {activeTab === 'teaching' && (
              <div className="scheme-content">
                <div className="scheme-form-section">
                  <h4>
                    <HiPlus />
                    Add Teaching Scheme
                  </h4>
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
                    <div className="scheme-form-row">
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
                    </div>
                    <div className="scheme-form-actions">
                      <button type="submit" className="btn primary">
                        <HiCheckCircle />
                        Add Scheme
                      </button>
                    </div>
                  </form>
                </div>

                <div className="scheme-list-section">
                  <h4>
                    <HiClipboardList />
                    Existing Teaching Schemes
                  </h4>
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
                            <HiTrash />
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
                  <h4>
                    <HiPlus />
                    Add Examination Scheme
                  </h4>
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
                    <div className="scheme-form-row">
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
                    </div>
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
                      <button type="submit" className="btn primary">
                        <HiCheckCircle />
                        Add Scheme
                      </button>
                    </div>
                  </form>
                </div>

                <div className="scheme-list-section">
                  <h4>
                    <HiClipboardList />
                    Existing Examination Schemes
                  </h4>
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
                            <HiTrash />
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
