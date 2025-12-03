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
  } = useData();
  const [roomForm, setRoomForm] = useState(createEmptyRoom());
  const [subjectForm, setSubjectForm] = useState({ id: '', name: '', code: '' });
  const [slotForm, setSlotForm] = useState({ id: '', label: '', start: '', end: '' });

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
          {subjects.map((subject) => (
            <div key={subject.id} className="table-row">
              <span>{subject.name}</span>
              <span>{subject.code}</span>
              <span>5</span>
              <button type="button" className="btn text" onClick={() => deleteEntity(setSubjects, subject.id)}>
                Delete
              </button>
            </div>
          ))}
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
    </div>
  );
};

export default ManageEntities;

