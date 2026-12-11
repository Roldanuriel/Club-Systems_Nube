import { authService } from '../servicios/autenticacion';

function rutaDestinoPorRol(role: string | undefined) {
  if (role === 'MONITOR') return '/monitor';
  if (role === 'ALUMNO') return '/alumno';
  if (['SUPERADMIN', 'ADMIN', 'OFICINA'].includes(String(role || ''))) return '/oficina';
  return '/';
}

export default defineNuxtRouteMiddleware(async to => {
  if (import.meta.server) return;
  const requiresAuth = Boolean(to.meta.requiresAuth);
  const isPublic = Boolean(to.meta.public);

  if (isPublic && to.path === '/') {
    if (!authService.isAuthenticated()) return;
    try {
      const user = await authService.getCurrentUser();
      if (!user) { authService.clearAuth(); return; }
      const role = (user as any)?.rol || (user as any)?.tipo;
      return navigateTo(rutaDestinoPorRol(role));
    } catch {
      authService.clearAuth();
      return;
    }
  }

  if (requiresAuth && !authService.isAuthenticated()) {
    return navigateTo({ path: '/', query: { redirect: to.fullPath } });
  }
  if (!authService.isAuthenticated()) return;

  let user: any = null;
  try {
    user = await authService.getCurrentUser();
  } catch {
    try {
      await authService.refreshToken();
      user = await authService.getCurrentUser();
    } catch {
      authService.clearAuth();
      return navigateTo('/');
    }
  }

  const role = user?.rol || user?.tipo;
  const allowedRoles = Array.isArray(to.meta.roles) ? (to.meta.roles as string[]) : [];
  if (allowedRoles.length && !allowedRoles.includes(role)) {
    return navigateTo(rutaDestinoPorRol(role));
  }
  if (isPublic && to.path === '/') {
    return navigateTo(rutaDestinoPorRol(role));
  }
});
