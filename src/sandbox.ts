import './styles/main.scss';
import { createMessageInput } from './components/message-input';

// Standalone component sandbox entry (served at /component). Mounts just the
// tool-picker message input in isolation, the way the project started.
document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('message-input-mount');
  if (mount) createMessageInput(mount);
});
