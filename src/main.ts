import './styles/main.scss';
import { createSetupPersona } from './persona/setup-persona';

document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('app');
  if (mount) createSetupPersona(mount);
});
