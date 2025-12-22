import variables from 'config/variables';
import { PureComponent } from 'react';

import { MdErrorOutline, MdRefresh } from 'react-icons/md';

import { Button } from 'components/Elements';

class ErrorBoundary extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      error: false,
    };
  }

  /**
   * If an error occurs, log the error, and set the state to error: true, and errorData: error.
   * @param {Error} error The error that occurred.
   * @returns An object with two properties: error and errorData.
   */
  static getDerivedStateFromError(error) {
    console.error(error);
    return {
      error: true,
    };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="emptyItems">
          <div className="emptyNewMessage">
            <MdErrorOutline />
            <span className="title">
              {variables.getMessage('modals.main.error_boundary.title')}
            </span>
            <span className="subtitle">
              {variables.getMessage('modals.main.error_boundary.message')}
            </span>
            <div className="buttonsRow">
              <Button
                type="settings"
                icon={<MdRefresh />}
                label={variables.getMessage('modals.main.error_boundary.refresh')}
                onClick={() => window.location.reload()}
              />
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
