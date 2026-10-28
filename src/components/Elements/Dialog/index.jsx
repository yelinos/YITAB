import Modal from 'react-modal';

function Dialog({
  className = '', overlayClassName = '', closeTimeoutMS = 200,
  appearance = 'standard', aria, children, ...props
}) {
  return (
    <Modal
      ariaHideApp={false}
      aria={{ modal: true, ...aria }}
      closeTimeoutMS={closeTimeoutMS}
      className={`${appearance === 'standard' ? 'Modal ' : ''}ui-dialog ${className}`.trim()}
      overlayClassName={`${appearance === 'standard' ? 'Overlay ' : ''}ui-dialog-overlay ${overlayClassName}`.trim()}
      {...props}
    >
      {children}
    </Modal>
  );
}

export { Dialog as default, Dialog };
