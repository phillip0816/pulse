// Every piece of interface text lives here. To add English later, copy this
// file to en.ts with the same keys and pick the file by the user's language.

export const es = {
  app: {
    name: 'Pulse',
    tagline: 'Corre con gente, no solo.',
    loading: 'Cargando…',
    comingSoon: 'Esta pantalla llega en el próximo hito.',
    retry: 'Reintentar',
  },
  tabs: {
    discover: 'Descubrir',
    myGroups: 'Mis Grupos',
    create: 'Crear',
    profile: 'Perfil',
  },
  auth: {
    signInTitle: 'Entra',
    signUpTitle: 'Crea tu cuenta',
    email: 'Correo',
    password: 'Contraseña',
    passwordHint: 'Mínimo 6 caracteres',
    signIn: 'Entrar',
    signUp: 'Crear cuenta',
    toSignUp: '¿Nuevo en Pulse? Crea tu cuenta',
    toSignIn: '¿Ya tienes cuenta? Entra',
    signOut: 'Cerrar sesión',
    checkEmail: 'Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve aquí.',
    errors: {
      invalid: 'Correo o contraseña incorrectos.',
      exists: 'Ya existe una cuenta con ese correo. Entra en su lugar.',
      weak: 'La contraseña necesita al menos 6 caracteres.',
      generic: 'No pudimos conectar. Revisa tu conexión e inténtalo otra vez.',
    },
  },
  onboarding: {
    step: (n: number, total: number) => `Paso ${n} de ${total}`,
    next: 'Siguiente',
    back: 'Atrás',
    finish: 'Empezar',
    nameTitle: '¿Cómo te llamas?',
    nameHint: 'Así te verán los organizadores y el grupo.',
    namePlaceholder: 'Tu nombre',
    cityTitle: '¿Dónde corres?',
    cityHint: 'Te mostramos grupos de tu ciudad. Puedes cambiarla cuando quieras.',
    activityTitle: '¿Qué haces y a qué ritmo?',
    activityHint: 'Te ayuda a encontrar grupos a tu ritmo.',
    soon: 'Pronto',
    paceLabel: 'Tu ritmo habitual',
    saveError: 'No pudimos guardar tu perfil. Inténtalo otra vez.',
  },
  activities: {
    running: 'Correr',
    hiking: 'Senderismo',
    cycling: 'Ciclismo',
    kayak: 'Kayak',
    football: 'Fútbol',
  } as Record<string, string>,
  units: {
    perKm: '/km',
    km: 'km',
    free: 'Gratis',
  },
} as const

export const t = es
