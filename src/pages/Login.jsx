import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login, users } = useAuth();
  const [selected, setSelected] = useState(users[0]?.id ?? '');
  const [error, setError] = useState('');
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
        <h1>EduSync Demo</h1>
        <p>Select a demo user to explore the portal.</p>

        <form onSubmit={handleLogin} className="login-form">
          <label>
            Choose Profile
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.role}
                </option>
              ))}
            </select>
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn primary wide">
            Enter Portal
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;

