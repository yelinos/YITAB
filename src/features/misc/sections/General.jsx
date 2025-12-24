import { memo } from 'react';

import variables from 'config/variables';

import { Switch, Dropdown } from 'components/Form/Settings';
import { Header, Row, Content, Action } from 'components/Layout/Settings';

const GENERAL_SECTION = 'modals.main.settings.sections.general';

// 新标签页打开搜索结果
const NewTabOptions = ({ final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${GENERAL_SECTION}.open_in_new_tab`) || '在新标签页中打开搜索结果'}
      subtitle={variables.getMessage(`${GENERAL_SECTION}.open_in_new_tab_subtitle`) || '搜索时在新标签页中打开结果'}
    />
    <Action>
      <Switch
        name="searchOpenInNewTab"
        category="general"
      />
    </Action>
  </Row>
);

// 默认以图搜图引擎
const ReverseImageEngineOptions = ({ final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${GENERAL_SECTION}.reverse_image_engine`) || '默认以图搜图引擎'}
      subtitle={variables.getMessage(`${GENERAL_SECTION}.reverse_image_engine_subtitle`) || '当前图片引擎不支持以图搜图时使用的引擎'}
    />
    <Action>
      <Dropdown
        name="reverseImageEngine"
        category="general"
        items={[
          { value: 'yandex', text: 'Yandex' },
          { value: 'google', text: 'Google Lens' },
        ]}
      />
    </Action>
  </Row>
);

// 图片压缩选项
const ImageCompressionOptions = ({ final = true }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${GENERAL_SECTION}.compress_image`) || '压缩上传图片'}
      subtitle={variables.getMessage(`${GENERAL_SECTION}.compress_image_subtitle`) || '以图搜图时自动压缩图片以加快上传速度'}
    />
    <Action>
      <Switch
        name="compressUploadImage"
        category="general"
        defaultValue={true}
      />
    </Action>
  </Row>
);

function GeneralOptions({ showHeader = true }) {
  return (
    <>
      {showHeader ? (
        <Header
          title={variables.getMessage(`${GENERAL_SECTION}.title`) || '通用'}
          report={false}
        />
      ) : null}
      <NewTabOptions />
      <ReverseImageEngineOptions />
      <ImageCompressionOptions final={true} />
    </>
  );
}

const MemoizedGeneralOptions = memo(GeneralOptions);
export { MemoizedGeneralOptions as default, MemoizedGeneralOptions as GeneralOptions };
