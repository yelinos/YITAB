import { useState, useEffect, useCallback, useRef } from 'react';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { Button } from 'components/Elements';
import variables from 'config/variables';
import { MdRefresh } from 'react-icons/md';
import { logger } from 'utils/logger';
import { getOnlinePreviews } from '../api/onlineBackground';

const OnlineSettings = () => {
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  const fetchPreviews = useCallback(async () => {
    setLoading(true);
    setPreviews([]);

    try {
      const images = await getOnlinePreviews();
      if (mountedRef.current) {
        setPreviews(images || []);
      }
    } catch (error) {
      logger.error(error);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchPreviews();
    return () => {
      mountedRef.current = false;
      setPreviews([]);
    };
  }, [fetchPreviews]);

  return (
    <div style={{ minHeight: '300px' }}>
      <Row>
        <Content
          title={variables.getMessage('modals.main.settings.sections.background.online.provider')}
          subtitle={variables.getMessage('modals.main.settings.sections.background.online.subtitle')}
        />
        <Action>
          <span style={{ fontWeight: 600 }}>Bing</span>
        </Action>
      </Row>

      <div className="settings-section" style={{ padding: '0 20px 20px' }}>
        <div
          style={{
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontWeight: 500 }}>
            {variables.getMessage('modals.main.settings.sections.background.presets.preview')}
          </span>
          <Button
            type="settings"
            icon={<MdRefresh className={loading ? 'fa-spin' : ''} />}
            label={variables.getMessage('modals.main.error_boundary.refresh')}
            onClick={fetchPreviews}
            disabled={loading}
          />
        </div>

        <div className="dropzone-content">
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>Loading...</div>
          ) : (
            <div className="images-row">
              {previews.map((url, index) => (
                <div key={index} className="customPreview">
                  <img
                    src={url}
                    className="customPreviewImage"
                    alt="Preview"
                    style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                  />
                </div>
              ))}
              {previews.length === 0 && !loading && (
                <div style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>
                  No images found
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnlineSettings;
