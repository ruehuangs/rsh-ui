// GlobalComponents for Volar
declare module 'vue' {
  export interface GlobalComponents {
    RshButton: (typeof import('rsh-ui'))['RshButton']
  }
}

export {}
