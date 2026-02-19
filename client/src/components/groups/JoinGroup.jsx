import React, { useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const JoinGroup = ({ onRequestSent }) => {
  const [formData, setFormData] = useState({
    groupName: '',
    pin: '',
    requestedRole: 'student'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useAuth();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.post('/groups/join-request', formData);
      if (response.data.success) {
        setSuccess('Join request sent successfully! Waiting for admin approval.');
        setFormData({ groupName: '', pin: '', requestedRole: 'student' });
        if (onRequestSent) {
          onRequestSent(response.data.request);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send join request');
    } finally {
      setLoading(false);
    }
  };

  // Determine available roles based on user's actual role
  const getAvailableRoles = () => {
    if (user?.role === 'teacher') {
      return [
        { value: 'student', label: 'Student' },
        { value: 'teacher', label: 'Teacher' }
      ];
    } else if (user?.role === 'cr') {
      return [
        { value: 'student', label: 'Student' },
        { value: 'cr', label: 'CR' }
      ];
    } else {
      return [{ value: 'student', label: 'Student' }];
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-semibold text-gray-800 mb-4">Join Existing Group</h3>
      
      {error && (
        <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      
      {success && (
        <div className="mb-4 bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-sm text-green-700">{success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="groupName" className="block text-sm font-medium text-gray-700 mb-1">
            Group Name
          </label>
          <input
            type="text"
            id="groupName"
            name="groupName"
            value={formData.groupName}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter group name"
          />
        </div>

        <div>
          <label htmlFor="pin" className="block text-sm font-medium text-gray-700 mb-1">
            Group PIN
          </label>
          <input
            type="text"
            id="pin"
            name="pin"
            value={formData.pin}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter group PIN"
          />
        </div>

        <div>
          <label htmlFor="requestedRole" className="block text-sm font-medium text-gray-700 mb-1">
            Request as Role
          </label>
          <select
            id="requestedRole"
            name="requestedRole"
            value={formData.requestedRole}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {getAvailableRoles().map(role => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            You can only request roles that match your actual role
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white ${
            loading ? 'bg-green-400' : 'bg-green-600 hover:bg-green-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200`}
        >
          {loading ? 'Sending Request...' : 'Request to Join'}
        </button>
      </form>
    </div>
  );
};

export default JoinGroup;