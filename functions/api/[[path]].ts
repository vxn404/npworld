import worker from "../../src/worker";

export const onRequest: PagesFunction = async (context) => {
  const env = {
    ...context.env,
    ASSETS: {
      fetch: (request: Request) => context.next(request)
    }
  };

  return worker.fetch(context.request, env as any);
};
