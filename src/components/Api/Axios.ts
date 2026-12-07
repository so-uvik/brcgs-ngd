import axios from "axios";
import MockAdapter from "axios-mock-adapter";

// shortcut: stand-in for the repo's axiosApi (the real one adds the bearer token in an interceptor).
const axiosApi = axios.create();

// This build has no backend: answer the existing endpoint the Administration page calls; anything else goes to the network.
new MockAdapter(axiosApi, { onNoMatch: "passthrough" }).onGet(/getAdministrationHomePageVisibility$/).reply(200, true);

export default axiosApi;
