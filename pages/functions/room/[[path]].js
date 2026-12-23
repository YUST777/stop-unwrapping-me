export const onRequest = ({ request, env }) => env.ROOMS.fetch(request);
