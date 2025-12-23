import variables from 'config/variables';
import { Header, Row, Content, Action } from 'components/Layout/Settings';
import { Button } from 'components/Elements';

function BackgroundEntry({ onOpen = () => {} }) {
  return (
    <>
      <Header title={variables.getMessage('modals.main.settings.sections.background.title')} />
      <Row final={true}>
        <Content
          title={variables.getMessage('modals.main.settings.sections.background.manage_title')}
          subtitle={variables.getMessage('modals.main.settings.sections.background.manage_subtitle')}
        />
        <Action>
          <Button
            type="settings"
            label={variables.getMessage('modals.main.settings.sections.background.manage_action')}
            onClick={onOpen}
          />
        </Action>
      </Row>
    </>
  );
}

export { BackgroundEntry as default, BackgroundEntry };
