import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login, users, roles, createProfile } = useAuth();
  const [selected, setSelected] = useState(users[0]?.id ?? '');
  const [error, setError] = useState('');
  const [newProfile, setNewProfile] = useState({
    name: '',
    role: roles[0],
    linkedFacultyId: '',
    linkedBatchId: '',
  });
  const navigate = useNavigate();

  const handleLogin = (event) => {
    event.preventDefault();
    const ok = login(selected);
    if (!ok) {
      setError('Please select a demo user to continue.');
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Student Portal</h1>
        <p>Create or choose a profile to explore.</p>

        <form onSubmit={handleLogin} className="login-form">
          <label>
            Choose Profile
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">-- Select saved profile --</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.role}
                </option>
              ))}
            </select>
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn primary wide" disabled={!selected}>
            Enter Portal
          </button>
        </form>

        <div className="divider muted small" style={{ textAlign: 'center', margin: '12px 0' }}>
          or create a profile
        </div>

        <form
          className="login-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!newProfile.name) {
              setError('Enter a name to create a profile.');
              return;
            }
            const id = createProfile(newProfile);
            setSelected(id);
            setError('');
            navigate('/dashboard');
          }}
        >
          <label>
            Name
            <input
              value={newProfile.name}
              onChange={(event) => setNewProfile((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label>
            Role
            <select
              value={newProfile.role}
              onChange={(event) => setNewProfile((prev) => ({ ...prev, role: event.target.value }))}
            >
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>
          <label>
            Linked Faculty ID (optional)
            <input
              value={newProfile.linkedFacultyId}
              onChange={(event) => setNewProfile((prev) => ({ ...prev, linkedFacultyId: event.target.value }))}
            />
          </label>
          <label>
            Linked Batch ID (optional)
            <input
              value={newProfile.linkedBatchId}
              onChange={(event) => setNewProfile((prev) => ({ ...prev, linkedBatchId: event.target.value }))}
            />
          </label>
          <button type="submit" className="btn ghost wide">
            Save Profile & Enter
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;

