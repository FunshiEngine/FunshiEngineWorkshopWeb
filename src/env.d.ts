/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** La API del Workshop con la sesión de quien navega. */
    api: import('./lib/api').Api;
    /** Cuenta con sesión iniciada, o null. */
    yo: import('./lib/api').Yo | null;
  }
}
