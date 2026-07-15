import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import store from './redux/store.js';
import { SocketProvider } from './context/SocketContext.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode> {/*helps developers to identify bugs & used during development*/}
    <Provider store={store}> {/* makes the redux store available to the entire application using useSelector and useDispatch */}
      <SocketProvider> {/*shares the socket connection with the all components eg: Chat, Notifications,online/offline status */}
        <BrowserRouter>{/*enables routing(page navigation) */}
          <App />
        </BrowserRouter>
      </SocketProvider>
    </Provider>
  </React.StrictMode>
);
