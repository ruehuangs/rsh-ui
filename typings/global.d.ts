// GlobalComponents for Volar
declare module 'vue' {
  export interface GlobalComponents {
    RshButton: (typeof import('rsh-ui'))['RshButton']
    RshChat: (typeof import('rsh-ui'))['RshChat']
    RshDodecaCalendar: (typeof import('rsh-ui'))['RshDodecaCalendar']
  }
}

export {}
