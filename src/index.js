export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({
        status: "ok",
        project: "HostDesk"
      });
    }

    return env.ASSETS.fetch(request);
  }
};
