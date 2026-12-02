import { createContext } from "react";

const defaultAuth = {
  user: null,
  status: "loading",
  suspended: false,
  login: async () => null,
  register: async () => null,
  updateUser: () => null,
  markSuspended: () => null,
  logout: async () => null
};

const AuthContext = createContext(defaultAuth);

export default AuthContext;
