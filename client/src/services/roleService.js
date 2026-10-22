import api from './api';

export const roleService = {
  getRoles: async () => {
    const res = await api.get('/roles');
    return res.data;
  },

  createRole: async (roleData) => {
    const res = await api.post('/roles', roleData);
    return res.data;
  },

  updateRole: async (roleId, roleData) => {
    const res = await api.put(`/roles/${roleId}`, roleData);
    return res.data;
  },

  deleteRole: async (roleId, reassignToRoleId = null) => {
    const res = await api.delete(`/roles/${roleId}`, {
      data: { reassignToRoleId },
      params: { reassignToRoleId }
    });
    return res.data;
  },

  assignRoleToUsers: async (roleId, userIds = []) => {
    const res = await api.post(`/roles/${roleId}/assign`, { userIds });
    return res.data;
  }
};
