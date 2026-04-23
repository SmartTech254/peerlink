const KEY = 'peerlink_use_student_app'

/** User explicitly opened the student app from the admin shell — allow this tab to use the student layout. */
export function allowStudentShellInSession() {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    // ignore
  }
}

export function clearStudentShellAccess() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export function isStudentShellAllowedInSession() {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
