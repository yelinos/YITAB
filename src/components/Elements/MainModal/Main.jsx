import { memo } from 'react';

import './scss/index.scss';
import ModalTopBar from './components/ModalTopBar';
import Settings from '../../../features/misc/views/Settings';

function MainModal({ modalClose }) {
  return (
    <div className="frame">
      <ModalTopBar onClose={modalClose} />
      <Settings />
    </div>
  );
}

export default memo(MainModal);
