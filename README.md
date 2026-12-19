# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.11.0 create --template minimal --types ts --add sveltekit-adapter="adapter:static" --install npm svelte-app
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

## Project structure

- `src/routes/+page.svelte` — homepage (edit this to customize the landing page)
- `src/routes/agents/+page.svelte` — agents listing page
- `src/lib/agents.ts` — agent data (add, remove, or edit agents here)
- `src/routes/+layout.svelte` — root layout with navigation and footer
- `svelte.config.js` — SvelteKit config (static adapter + base path)
- `.github/workflows/deploy.yml` — GitHub Actions deployment to GitHub Pages

## Agents

The app includes an `/agents` page that lists agents defined in `src/lib/agents.ts`.
Each agent has an id, name, role, description, status (`idle`/`active`/`busy`), and capabilities.
Edit `src/lib/agents.ts` to add or remove agents, then visit `/agents`.

## Deploying to GitHub Pages

This project uses [`@sveltejs/adapter-static`](https://github.com/sveltejs/kit/tree/master/packages/adapter-static) and GitHub Actions to deploy to GitHub Pages.

1. Create a repository on GitHub and push this project to it:

   ```sh
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

2. In the repository settings on GitHub, go to **Pages** and set the build source to **GitHub Actions**.

3. Push to `main`. The workflow in `.github/workflows/deploy.yml` will build the site and deploy it.

### Base path

- User/organization site (`<user>.github.io`): leave `PATH_BASE` empty (default).
- Project site (`<user>.github.io/<repo>`): set `PATH_BASE` to `/<repo>` in the workflow's build job, e.g. `PATH_BASE: '/svelte-app'`.

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```
