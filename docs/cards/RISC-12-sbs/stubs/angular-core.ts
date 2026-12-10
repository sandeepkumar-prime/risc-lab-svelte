// Stand-in for @angular/core: the services only use @Injectable.
export const Injectable = (_opts?: unknown) => (cls: unknown) => cls;
