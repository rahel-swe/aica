import app from './app';

app.listen(Bun.env.PORT, () => {
  console.log(`Server is running on http://localhost:${Bun.env.PORT}`);
});

export default app;
