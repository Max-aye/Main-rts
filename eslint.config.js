import globals from 'globals'

const rules={
  'no-undef':'error','no-import-assign':'error','no-const-assign':'error',
  'no-unused-vars':['error',{args:'none',caughtErrors:'none'}],
  'no-dupe-keys':'error','no-dupe-class-members':'error','no-unreachable':'error',
  'no-self-assign':'error','no-unexpected-multiline':'error','no-fallthrough':'error',
  'no-unsafe-finally':'error','no-constant-binary-expression':'error'
}
export default [
  {files:['src/**/*.js'],languageOptions:{globals:globals.browser},rules},
  {files:['tests/**/*.mjs','tools/**/*.mjs'],languageOptions:{globals:globals.node},rules}
]
