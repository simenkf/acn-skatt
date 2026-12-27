declare const __VERSION__: string

// Native tsc cannot parse the root component; vue-tsc checks the Vue sources.
declare module '*/App.vue' {
  const app: import('vue').DefineComponent
  export default app
}
