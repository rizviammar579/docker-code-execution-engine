import Docker from "dockerode";

const docker: Docker = new Docker({
    socketPath: "/var/run/docker.sock"
});

export default docker;
