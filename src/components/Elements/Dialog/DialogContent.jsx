import { useId } from 'react';
import { MdClose } from 'react-icons/md';
import { IconButton } from '../Button';
import { Surface } from '../Surface';

function DialogContent({ title, titleId, closeLabel, onClose, footer, children }) {
  const generatedId = useId();
  return (
    <Surface variant="panel" className="smallModal">
      <div className="shareHeader">
        <span className="title" id={titleId || generatedId}>{title}</span>
        <IconButton aria-label={closeLabel} tooltipTitle={closeLabel} onClick={onClose}>
          <MdClose />
        </IconButton>
      </div>
      {children}
      {footer ? <div className="resetFooter">{footer}</div> : null}
    </Surface>
  );
}

export { DialogContent as default, DialogContent };
