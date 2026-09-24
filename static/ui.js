// DOM elements cache
const elements = {};

// =============================================================================
// REUSABLE UI COMPONENT BUILDERS
// =============================================================================

const UIBuilder = {
  // Create element with properties and children
  createElement(tag, props = {}, children = []) {
    const element = document.createElement(tag);

    // Set properties
    Object.entries(props).forEach(([key, value]) => {
      if (key === 'onClick' && typeof value === 'function') {
        // Special handling for onClick to ensure it works
        element.addEventListener('click', value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        // Other event handlers
        const eventName = key.slice(2).toLowerCase();
        element.addEventListener(eventName, value);
      } else if (key === 'className') {
        element.className = value;
      } else if (key === 'htmlFor') {
        // The DOM property is htmlFor, the attribute is for. Callers here
        // write htmlFor, which otherwise fell through to setAttribute and
        // produced a dead "htmlfor" attribute - so every label written this
        // way was tied to nothing, and tapping it did not focus its input
        element.htmlFor = value;
      } else if (key === 'textContent') {
        element.textContent = value;
      } else if (key === 'innerHTML') {
        element.innerHTML = value;
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(element.style, value);
      } else {
        element.setAttribute(key, value);
      }
    });

    // Add children
    children.forEach(child => {
      if (typeof child === 'string') {
        element.appendChild(document.createTextNode(child));
      } else if (child && child.nodeType) {
        element.appendChild(child);
      }
    });

    return element;
  },

  // Create a simple button
  createButton(text, onClick, className = '', icon = null) {
    const button = document.createElement('button');
    button.className = `font-medium rounded-lg transition-colors flex items-center justify-center ${className}`;

    if (icon) {
      const iconEl = document.createElement('i');
      iconEl.setAttribute('data-lucide', icon);
      iconEl.className = 'mr-2';
      button.appendChild(iconEl);
    }

    button.appendChild(document.createTextNode(text));

    if (onClick) {
      button.addEventListener('click', onClick);
    }

    return button;
  },

  createModal(config) {
    const {
      title,        // string - Modal title
      content,      // HTMLElement|string - Modal content
      actions = [], // Array of action button configs
      size = 'md',  // Modal size ('sm', 'md', 'lg', 'xl')
      onClose = null// Callback when modal is closed
    } = config;

    // Size classes
    const sizeClasses = {
      'sm': 'max-w-sm',
      'md': 'max-w-md',
      'lg': 'max-w-lg',
      'xl': 'max-w-2xl'
    };

    // Create modal backdrop
    const modalBackdrop = this.createElement('div', {
      className: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000]'
    });

    // Create modal container
    const modalContainer = this.createElement('div', {
      className: `bg-white rounded-lg shadow-xl p-6 w-full ${sizeClasses[size]} mx-4 max-h-[90vh] overflow-y-auto`
    });

    // Add title if provided
    if (title) {
      const titleElement = this.createElement('h3', {
        className: 'text-xl font-bold mb-4',
        textContent: title
      });
      modalContainer.appendChild(titleElement);
    }

    // Add content
    if (content) {
      const contentContainer = this.createElement('div', {
        className: 'modal-content'
      });

      if (typeof content === 'string') {
        contentContainer.innerHTML = content;
      } else if (content.nodeType) {
        contentContainer.appendChild(content);
      }

      modalContainer.appendChild(contentContainer);
    }

    // Add actions if provided
    if (actions.length > 0) {
      const actionsContainer = this.createElement('div', {
        className: 'flex gap-4 mt-6 pt-4 border-t'
      });

      actions.forEach(action => {
        const button = this.createButton(
          action.text,
          action.onClick,
          action.className || 'flex-1 py-2 px-4 rounded-lg transition-colors',
          action.icon
        );

        if (action.type) {
          button.type = action.type;
        }

        actionsContainer.appendChild(button);
      });

      modalContainer.appendChild(actionsContainer);
    }

    modalBackdrop.appendChild(modalContainer);

    // Close function
    const closeModal = () => {
      if (onClose) onClose();
      if (modalBackdrop.parentNode) {
        modalBackdrop.parentNode.removeChild(modalBackdrop);
      }
      document.removeEventListener('keydown', handleEscapeKey);
    };

    // Handle escape key
    const handleEscapeKey = (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    document.addEventListener('keydown', handleEscapeKey);

    // Add close method to modal for external access
    modalBackdrop.close = closeModal;

    return modalBackdrop;
  },

  createLoadingDisplay(message = 'Loading...') {
    const loadingDiv = this.createElement('div', {
      className: 'flex items-center justify-center py-12'
    });

    const loadingSpinner = this.createElement('div', {
      className: 'animate-spin h-8 w-8 border-4 border-gray-300 rounded-full border-t-purple-600 mr-4'
    });
    loadingDiv.appendChild(loadingSpinner);

    const loadingText = this.createElement('p', {
      className: 'text-gray-600',
      textContent: message
    });
    loadingDiv.appendChild(loadingText);

    return loadingDiv;
  },

  createErrorDisplay(message = 'Something went wrong', onRetry = null) {
    const errorDiv = this.createElement('div', {
      className: 'text-center py-8 bg-red-50 rounded-lg border border-red-200'
    });

    const errorIcon = this.createElement('i', {
      'data-lucide': 'alert-circle',
      className: 'w-12 h-12 text-red-400 mx-auto mb-3'
    });
    errorDiv.appendChild(errorIcon);

    const errorText = this.createElement('p', {
      className: 'text-red-700 mb-4',
      textContent: message
    });
    errorDiv.appendChild(errorText);

    if (onRetry) {
      const retryButton = this.createButton(
        'Retry',
        onRetry,
        'bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors inline-flex items-center',
        'refresh-cw'
      );
      errorDiv.appendChild(retryButton);
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      setTimeout(() => window.lucide.createIcons(), 0);
    }

    return errorDiv;
  },

  createEmptyState(config) {
    const {
      icon = 'inbox',
      title = 'No items found',
      message = 'There are no items to display',
      action = null
    } = config;

    const emptyDiv = this.createElement('div', {
      className: 'text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300'
    });

    const emptyIcon = this.createElement('i', {
      'data-lucide': icon,
      className: 'w-12 h-12 text-gray-400 mx-auto mb-3'
    });
    emptyDiv.appendChild(emptyIcon);

    const emptyTitle = this.createElement('h4', {
      className: 'text-lg font-medium text-gray-900 mb-2',
      textContent: title
    });
    emptyDiv.appendChild(emptyTitle);

    const emptyText = this.createElement('p', {
      className: 'text-gray-600 mb-4',
      textContent: message
    });
    emptyDiv.appendChild(emptyText);

    if (action) {
      const actionButton = this.createButton(
        action.text,
        action.onClick,
        action.className || 'bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors inline-flex items-center',
        action.icon
      );
      emptyDiv.appendChild(actionButton);
    }

    return emptyDiv;
  }
};

// =============================================================================
// INITIALIZATION
// =============================================================================

// Called from index.html once every app script has loaded. Initialization
// must not start earlier: the QR flow triggered here can finish (and try to
// render pages such as the host panel) before host.js/site-admin.js have
// loaded, which crashes the render and leaves the page blank.
function initializeApp() {
  console.log('All scripts loaded, initializing app');

  // Cache main elements
  elements.root = document.getElementById('root');
  elements.errorContainer = document.getElementById('error-container');

  if (!elements.root) {
    console.error('Root element not found! Initialization failed.');
    return;
  }

  // Parse URL parameters for QR code
  const urlParams = new URLSearchParams(window.location.search);
  let qrIdToProcess = urlParams.get('id');

  if (qrIdToProcess) {
    console.log('QR code ID found in URL:', qrIdToProcess);
    // Clean the URL immediately
    try {
      const baseUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({ path: baseUrl }, "", baseUrl);
      console.log('URL cleaned. Proceeding with QR ID:', qrIdToProcess);
    } catch (e) {
      console.warn('Could not clean URL using history.replaceState:', e);
    }
  }

  // Initialize authentication state from localStorage
  const authState = getAuthState();
  if (authState.isHost) {
    appState.hostId = authState.hostId;
    console.log('Found host ID in localStorage:', authState.hostId);
  }

  // Load game data if we have a game ID, then process QR code
  if (authState.hasGame) {
    console.log('Found game ID in localStorage:', authState.gameId);
    fetchGameData(authState.gameId)
      .then(() => {
        if (qrIdToProcess) {
          console.log('Processing stored QR ID after game data load:', qrIdToProcess);
          handleQRCode(qrIdToProcess);
          qrIdToProcess = null;
        }
      })
      .catch(err => {
        console.error('Error loading game data:', err);
        if (qrIdToProcess) {
          console.log('Processing stored QR ID after game data load error:', qrIdToProcess);
          handleQRCode(qrIdToProcess);
          qrIdToProcess = null;
        }
      });
  } else if (qrIdToProcess) {
    console.log('No game loaded, processing stored QR ID:', qrIdToProcess);
    handleQRCode(qrIdToProcess);
    qrIdToProcess = null;
  } else {
    renderApp();
  }

  // Set team/player info from localStorage if available
  if (authState.hasTeam) {
    appState.gameData.currentTeam = authState.teamId;
    appState.gameData.currentPlayer = authState.playerId;
    console.log('Found team ID in localStorage:', authState.teamId);
  }

  // Cooldown lockouts persist across reloads (Section 14) - keep the banner live
  startCooldownBannerMonitoring();

  // Last, and deliberately not awaited: the first paint above is drawn from
  // the page shell, and this only corrects it if the server disagrees. See
  // refreshPublicSettings in core.js for when that happens.
  refreshPublicSettings();
}


function loadQRCodeLibrary() {
  return new Promise((resolve, reject) => {
    // Check if QRCode library is already loaded
    if (window.QRCode) {
      resolve();
      return;
    }

    // Create script element to load QRCode.js
    const script = UIBuilder.createElement('script', {
      src: window.assetUrl('/libs/qrcode.min.js'),
      onLoad: () => {
        console.log('QRCode library loaded successfully');
        resolve();
      },
      onError: () => {
        console.error('Failed to load QRCode library');
        reject(new Error('Failed to load QR code library'));
      }
    });
    document.head.appendChild(script);
  });
}

// =============================================================================
// NAVIGATION AND STATE MANAGEMENT
// =============================================================================

// Pages that keep a live GPS fix. baseView is included: the player is standing
// at a base there, so keeping the fix warm means the next scan doesn't wait on
// a cold GPS lock. core.js reads this too - a player who has just accepted the
// privacy notice only starts tracking if they are still on a page that needs it.
const GPS_PAGES = ['gameView', 'scanQR', 'hostPanel', 'qrAssignment', 'baseView'];

function pageUsesGPS(page) {
  return GPS_PAGES.includes(page);
}

function navigateTo(page) {
  console.log('Navigating to:', page);
  const previousPage = appState.page;
  appState.page = page;

  // Stop polling if leaving game view
  if (page !== 'gameView') {
    stopScorePolling();
  }

  // Player positions are only drawn on the pages that show the game map;
  // initGameMap restarts the polling when one of those maps is built
  if (page !== 'hostPanel' && page !== 'gameView') {
    stopPlayerPositionPolling();
  }

  // Leaving the scanner page (the only page that renders the camera feed):
  // shut the camera down. Without this a scan that navigates onwards - to the
  // base view, or the host's QR assignment form - leaves the camera running
  // and still detecting the code the phone is pointed at.
  if (previousPage === 'scanQR' && page !== 'scanQR') {
    stopQRScanner();
  }

  // Start polling if entering game view
  if (page === 'gameView') {
    startScorePolling();
  }

  // GPS tracking management
  const wasOnGPSPage = pageUsesGPS(previousPage);
  const isOnGPSPage = pageUsesGPS(page);

  if (!wasOnGPSPage && isOnGPSPage) {
    // Starting GPS tracking
    startGPSTracking();
  } else if (wasOnGPSPage && !isOnGPSPage) {
    // Stopping GPS tracking
    stopGPSTracking();
  }

  if (appState.page === 'gameView' || appState.page === 'hostPanel') {
    if (gameMapInstance) {
      try {
        gameMapInstance.remove();
      } catch (e) {
        console.warn('Error cleaning up map:', e);
      }
      gameMapInstance = null;
    }
  }

  // Announcements are not tied to one page - start polling as soon as there
  // is a game to follow (no-ops when there isn't, or when already running)
  startAnnouncementPolling();

  if (page === 'siteAdminPanel' && appState.siteAdmin.isAuthenticated) {
    // Trigger host data loading if not already loaded/loading
    if (!appState.siteAdmin.hostsLoaded && !appState.siteAdmin.hostsLoading) {
      loadSiteAdminHosts();
    }
  }

  // Clear admin data when leaving site admin
  if (appState.page !== 'siteAdminPanel' && appState.page !== 'siteAdminLogin') {
    clearSiteAdminData();
  }

  renderApp();
}

function clearError() {
  appState.error = null;
  renderApp();
}

// =============================================================================
// PAGE RENDERING COMPONENTS
// =============================================================================

// Landing Page
function renderLandingPage() {
  const container = document.createElement('div');
  container.className = 'text-center py-10';

  // Logo. The height is set here rather than with a Tailwind class because
  // the prebuilt stylesheet carries no size this large.
  const logo = document.createElement('img');
  logo.src = window.assetUrl('/icons/icon.svg');
  logo.alt = '';
  logo.className = 'mx-auto mb-8';
  logo.style.height = '9rem';
  logo.style.width = 'auto';
  container.appendChild(logo);

  // Title and description
  const title = document.createElement('h2');
  title.className = 'text-3xl font-bold mb-4';
  title.textContent = 'Welcome to QR Conquest!';
  container.appendChild(title);

  const description = document.createElement('p');
  description.className = 'mb-8';
  description.textContent = 'Scan QR codes, capture bases, and score points for your team.';
  container.appendChild(description);

  // Button container
  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'flex flex-col space-y-4 max-w-xs mx-auto';

  // Show different buttons based on user state
  const authState = getAuthState();

  if (authState.hasGame) {
    // Add instruction text
    const instructionText = document.createElement('p');
    instructionText.className = 'mb-6 text-sm text-gray-600';
    instructionText.textContent = 'To join a team, you must scan its QR code. Ask the game host for team QR codes.';
    container.appendChild(instructionText);

    // Continue Game button (if in a team)
    if (authState.hasTeam) {
      const continueButton = UIBuilder.createButton('Continue Game', function() {
        navigateTo('gameView');
      }, 'bg-green-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-green-700 w-full');
      buttonContainer.appendChild(continueButton);
    } else {
      // Join Game button
      const joinButton = UIBuilder.createButton('Scan Team QR Code', function() {
        navigateTo('scanQR');
      }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full');
      buttonContainer.appendChild(joinButton);
    }

    // Host Panel button (if host)
    if (authState.isHost) {
      const hostButton = UIBuilder.createButton('Game Management', function() {
        navigateTo('hostPanel');
      }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full');
      buttonContainer.appendChild(hostButton);
    }

    // Leave Game button
    const leaveButton = UIBuilder.createButton('Leave Game', function() {
      clearGameData();
    }, 'bg-gray-600 text-white py-2 px-6 rounded-lg shadow-md hover:bg-gray-700 w-full');
    buttonContainer.appendChild(leaveButton);
  } else if (authState.isHost) {
    // Host is authenticated but no game loaded
    const hostWelcome = document.createElement('p');
    hostWelcome.className = 'mb-6 text-purple-700';
    hostWelcome.textContent = `Welcome, ${authState.hostName || 'Host'}!`;
    container.appendChild(hostWelcome);

    // Host Game button
    const hostButton = UIBuilder.createButton('Host a Game', function() {
      navigateTo('hostPanel');
    }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full');
    buttonContainer.appendChild(hostButton);

    // Scan QR Code button
    const scanButton = UIBuilder.createButton('Scan QR Code', function() {
      navigateTo('scanQR');
    }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full');
    buttonContainer.appendChild(scanButton);

    // Logout button
    const logoutButton = UIBuilder.createButton('Logout', function() {
      logoutHost();
    }, 'bg-gray-600 text-white py-2 px-6 rounded-lg shadow-md hover:bg-gray-700 w-full');
    buttonContainer.appendChild(logoutButton);
  } else {
    // Not authenticated, not in a game
    // Scan QR Code button
    const scanButton = UIBuilder.createButton('Scan QR Code', function() {
      navigateTo('scanQR');
    }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full');
    buttonContainer.appendChild(scanButton);
  }

  container.appendChild(buttonContainer);

  return container;
}

// Game View
function renderGameView() {
  const container = document.createElement('div');

  // Bonus round banner - explains the collection phase to players
  if (appState.gameData.status === 'bonus') {
    const perBase = appState.gameData.settings?.bonus_points_per_base;
    const remaining = (appState.gameData.bases || [])
      .filter(base => !base.deleted_at && !base.collectedBy && !base.returnedAt).length;

    const bonusBanner = UIBuilder.createElement('div', {
      className: 'bg-yellow-100 border border-yellow-400 text-yellow-800 rounded-lg p-4 mb-6'
    });

    bonusBanner.appendChild(UIBuilder.createElement('p', {
      className: 'font-bold mb-1',
      textContent: '🏁 Bonus Round - collect the bases!'
    }));

    bonusBanner.appendChild(UIBuilder.createElement('p', {
      className: 'text-sm',
      textContent: `The main game has ended and bases no longer score points for being held. ` +
        `Scan a base where it stands to collect it, then bring the QR code back to the host` +
        `${perBase ? ` for ${perBase} bonus points` : ' for bonus points'}.`
    }));

    bonusBanner.appendChild(UIBuilder.createElement('p', {
      className: 'text-sm font-semibold mt-1',
      id: 'bonus-remaining-count',
      textContent: `${remaining} base${remaining === 1 ? '' : 's'} still out there.`
    }));

    container.appendChild(bonusBanner);
  }

  // Scoreboard section
  const scoreboardSection = document.createElement('div');
  scoreboardSection.className = 'mb-6';

  const scoreboardTitle = document.createElement('h2');
  scoreboardTitle.className = 'text-2xl font-bold mb-2';
  scoreboardTitle.textContent = 'Scoreboard';
  scoreboardSection.appendChild(scoreboardTitle);

  const scoreboardContainer = document.createElement('div');
  scoreboardContainer.className = 'bg-white rounded-lg shadow-md p-4';
  scoreboardContainer.id = 'scoreboard-container'; // Add ID for updates
  scoreboardSection.appendChild(scoreboardContainer);

  container.appendChild(scoreboardSection);

  // Map section
  const mapSection = document.createElement('div');
  mapSection.className = 'mb-6';

  const mapTitle = document.createElement('h2');
  mapTitle.className = 'text-2xl font-bold mb-2';
  mapTitle.textContent = 'Map';
  mapSection.appendChild(mapTitle);

  const mapContainerElement = document.createElement('div');
  mapContainerElement.id = 'map-container';
  mapContainerElement.className = 'bg-gray-200 rounded-lg shadow-md h-80 md:h-96 relative';
  mapSection.appendChild(mapContainerElement);

  // GPS status below map (unobtrusive)
  const gpsStatusContainer = document.createElement('div');
  gpsStatusContainer.className = 'mt-2 flex justify-center';
  gpsStatusContainer.appendChild(createGPSStatusIndicator());
  mapSection.appendChild(gpsStatusContainer);

  container.appendChild(mapSection);

  // Action buttons
  const actionsContainer = document.createElement('div');
  actionsContainer.className = 'flex gap-4';

  const scanButton = UIBuilder.createButton('Scan QR Code', function() {
    navigateTo('scanQR');
  }, 'flex-1 bg-green-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-green-700', 'qr-code');
  actionsContainer.appendChild(scanButton);
  container.appendChild(actionsContainer);

  // Initialise the scoreboard with current data
  setTimeout(() => {
    updateScoreboard();
    initGameMap();
    updateGPSStatusDisplay();
  }, 0);

  return container;
}

// Loading Screen
function renderLoadingScreen() {
  const container = document.createElement('div');
  container.className = 'flex flex-col items-center justify-center h-64';

  const spinner = document.createElement('div');
  spinner.className = 'animate-spin h-12 w-12 border-4 border-purple-600 rounded-full border-t-transparent mb-4';
  container.appendChild(spinner);

  const text = document.createElement('p');
  text.textContent = 'Loading...';
  container.appendChild(text);

  return container;
}

// Error Screen
function renderErrorScreen() {
  const container = document.createElement('div');
  container.className = 'bg-red-100 border border-red-400 rounded p-4 text-center';

  const title = document.createElement('h2');
  title.className = 'text-xl font-bold text-red-800 mb-2';
  title.textContent = 'Error';
  container.appendChild(title);

  const message = document.createElement('p');
  message.className = 'text-red-700 mb-4';
  message.textContent = appState.error;
  container.appendChild(message);

  const button = UIBuilder.createButton('Dismiss', function() {
    clearError();
  }, 'bg-purple-600 text-white py-2 px-4 rounded-lg');
  container.appendChild(button);

  return container;
}

// Results Page
function renderResultsPage() {
  const container = UIBuilder.createElement('div', { className: 'text-center py-10' });

  // Find the winner (team with highest score)
  let winner = { name: 'No Team', score: 0, color: 'bg-gray-500' };

  if (appState.gameData.teams && appState.gameData.teams.length > 0) {
    winner = appState.gameData.teams.reduce(function(prev, current) {
      return (prev.score || 0) > (current.score || 0) ? prev : current;
    }, appState.gameData.teams[0]);
  }

  // Title
  const title = UIBuilder.createElement('h2', {
    className: 'text-3xl font-bold mb-8',
    textContent: 'Game Results'
  });
  container.appendChild(title);

  // Winner section
  const winnerSection = UIBuilder.createElement('div', { className: 'mb-10' });

  const trophyContainer = UIBuilder.createElement('div', {
    className: 'inline-block p-6 rounded-full ' + winner.color + ' text-white mb-4'
  });

  const trophy = UIBuilder.createElement('span', {
    className: 'text-3xl',
    textContent: '🏆'
  });
  trophyContainer.appendChild(trophy);

  winnerSection.appendChild(trophyContainer);

  const winnerName = UIBuilder.createElement('h3', {
    className: 'text-2xl font-bold',
    textContent: winner.name + ' Wins!'
  });
  winnerSection.appendChild(winnerName);

  const winnerScore = UIBuilder.createElement('p', {
    className: 'text-xl',
    textContent: (winner.score || 0) + ' points'
  });
  winnerSection.appendChild(winnerScore);

  container.appendChild(winnerSection);

  // Final scores section
  const scoresSection = UIBuilder.createElement('div', {
    className: 'max-w-md mx-auto bg-white rounded-lg shadow-md p-6 mb-8'
  });

  const scoresTitle = UIBuilder.createElement('h3', {
    className: 'text-xl font-semibold mb-4',
    textContent: 'Final Scores'
  });
  scoresSection.appendChild(scoresTitle);

  if (appState.gameData.teams && appState.gameData.teams.length > 0) {
    // Sort teams by score (descending)
    const sortedTeams = [].concat(appState.gameData.teams).sort(function(a, b) {
      return (b.score || 0) - (a.score || 0);
    });

    sortedTeams.forEach(function(team, index) {
      const teamRow = UIBuilder.createElement('div', {
        className: 'flex justify-between py-2 border-b last:border-b-0'
      });

      const teamNameContainer = UIBuilder.createElement('div', {
        className: 'flex items-center'
      });

      const rank = UIBuilder.createElement('span', {
        className: 'font-bold mr-2',
        textContent: '#' + (index + 1)
      });
      teamNameContainer.appendChild(rank);

      const teamColor = UIBuilder.createElement('div', {
        className: 'w-3 h-3 rounded-full ' + team.color + ' mr-2'
      });
      teamNameContainer.appendChild(teamColor);

      const teamName = UIBuilder.createElement('span', {
        textContent: team.name
      });
      teamNameContainer.appendChild(teamName);

      teamRow.appendChild(teamNameContainer);

      const teamScore = UIBuilder.createElement('span', {
        className: 'font-bold',
        textContent: (team.score || 0) + ' pts'
      });
      teamRow.appendChild(teamScore);

      scoresSection.appendChild(teamRow);
    });
  } else {
    const noTeams = UIBuilder.createElement('p', {
      className: 'text-center text-gray-600',
      textContent: 'No teams available'
    });
    scoresSection.appendChild(noTeams);
  }

  container.appendChild(scoresSection);

  // Action buttons
  const actionsContainer = UIBuilder.createElement('div', {
    className: 'flex flex-col space-y-4 max-w-xs mx-auto'
  });

  const homeButton = UIBuilder.createButton('Back to Home', function() {
    navigateTo('landing');
  }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700');
  actionsContainer.appendChild(homeButton);

  const newGameButton = UIBuilder.createButton('New Game', clearGameData, 'bg-gray-600 text-white py-2 px-6 rounded-lg shadow-md hover:bg-gray-700');
  actionsContainer.appendChild(newGameButton);

  container.appendChild(actionsContainer);

  return container;
}

// QR scanner state, module-scoped so that a re-render of the scanner page
// cannot leave a second camera and scan loop running. Each scan loop claims
// a generation when it starts; loops from an earlier render see the number
// has moved on and exit, instead of also scanning the new video feed and
// firing handleQRCode again for the same code the phone is still pointed at.
let videoStream = null;
let activeDeviceId = null;
let scanning = false;
let scannerGeneration = 0;

// Pending setTimeout that brings the camera up after the page renders. Held
// so a stop can cancel it: two renders in quick succession would otherwise
// queue two camera starts, and the loser of that race leaks a live stream.
let scannerInitTimer = null;

// True while a detected code is being handled. Handling a code re-renders
// this page (the loading screen, then back again), and without this the
// scanner would restart mid-flight and detect the same code a second time.
let qrHandlingInFlight = false;

// Shut down the camera and invalidate any running scan loop
function stopQRScanner() {
  scanning = false;
  scannerGeneration++;

  if (scannerInitTimer) {
    clearTimeout(scannerInitTimer);
    scannerInitTimer = null;
  }

  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
    videoStream = null;
  }

  const videoElement = document.getElementById('qr-video');
  if (videoElement && videoElement.srcObject) {
    videoElement.srcObject = null;
  }
}

// Shared by both scan loops: hand a detected code off for processing, with
// the camera stopped so it can't fire again for the code still in frame.
function handleDetectedQRCode(qrCode) {
  stopQRScanner();
  qrHandlingInFlight = true;

  const context = appState.page === 'qrAssignment' ? 'assignment' : 'scan';
  setTimeout(function () {
    Promise.resolve()
      .then(function () { return handleQRCode(qrCode, context); })
      .catch(function (err) { console.error('Error handling scanned QR code:', err); })
      .then(function () {
        qrHandlingInFlight = false;
        // Still on the scanner page - the scan didn't lead anywhere (an
        // unknown code, say), so give the player the camera back
        if (appState.page === 'scanQR') {
          renderApp();
        }
      });
  }, 500);
}

// QR Scanner
function renderQRScanner() {
  // Tear down a scanner left over from a previous render of this page
  stopQRScanner();

  const container = document.createElement('div');
  container.className = 'text-center';

  // Different title based on context
  const title = document.createElement('h2');
  title.className = 'text-2xl font-bold mb-6';

  if (appState.page === 'qrAssignment') {
    title.textContent = 'Scan QR Code to Assign';
  } else {
    title.textContent = 'Scan QR Code';
  }

  container.appendChild(title);

  // Add instructions for host mode
  const authState = getAuthState();
  if (authState.isHost) {
    const instructionBox = document.createElement('div');
    instructionBox.className = 'bg-purple-100 border border-purple-400 text-purple-700 px-4 py-3 rounded mb-4';

    const instructionTitle = document.createElement('p');
    instructionTitle.className = 'font-bold';
    instructionTitle.textContent = 'Host Instructions:';
    instructionBox.appendChild(instructionTitle);

    const instructionText = document.createElement('p');
    instructionText.textContent = 'Scan a QR code to create a new team or base. All team and base creation must start by scanning a QR code first.';
    instructionBox.appendChild(instructionText);

    container.appendChild(instructionBox);
  }

  // Main QR scanner UI
  const scannerContainer = document.createElement('div');
  scannerContainer.className = 'bg-white rounded-lg shadow-md p-4 mb-6';

  // Camera feed container
  const cameraContainer = document.createElement('div');
  cameraContainer.className = 'relative bg-gray-900 rounded-lg overflow-hidden mb-4';
  cameraContainer.style.height = '350px';
  cameraContainer.style.maxWidth = '100%';
  cameraContainer.style.margin = '0 auto';

  // Video element for the camera feed
  const videoElement = document.createElement('video');
  videoElement.id = 'qr-video';
  videoElement.className = 'w-full h-full object-cover';
  videoElement.setAttribute('playsinline', 'true');
  videoElement.setAttribute('autoplay', 'true');
  videoElement.setAttribute('muted', 'true');
  cameraContainer.appendChild(videoElement);

  // Canvas for video processing (hidden)
  const canvasElement = document.createElement('canvas');
  canvasElement.id = 'qr-canvas';
  canvasElement.style.display = 'none';
  cameraContainer.appendChild(canvasElement);

  // Scanner overlay/viewfinder
  const scannerOverlay = document.createElement('div');
  scannerOverlay.className = 'absolute inset-0 flex items-center justify-center';

  const viewfinder = document.createElement('div');
  viewfinder.className = 'border-2 border-purple-500 rounded-lg w-64 h-64 opacity-60';
  scannerOverlay.appendChild(viewfinder);

  cameraContainer.appendChild(scannerOverlay);

  // Loading indicator
  const loadingIndicator = document.createElement('div');
  loadingIndicator.className = 'absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 text-white';
  loadingIndicator.id = 'camera-loading';

  const loadingSpinner = document.createElement('div');
  loadingSpinner.className = 'animate-spin h-10 w-10 border-4 border-purple-500 rounded-full border-t-transparent mb-2';
  loadingIndicator.appendChild(loadingSpinner);

  const loadingText = document.createElement('p');
  loadingText.className = 'text-sm';
  loadingText.textContent = 'Accessing camera...';
  loadingIndicator.appendChild(loadingText);

  cameraContainer.appendChild(loadingIndicator);

  // Camera selection dropdown
  const cameraSelectContainer = document.createElement('div');
  cameraSelectContainer.className = 'mb-4';

  const cameraSelectLabel = document.createElement('label');
  cameraSelectLabel.htmlFor = 'camera-select';
  cameraSelectLabel.className = 'block text-sm font-medium text-gray-700 mb-1';
  cameraSelectLabel.textContent = 'Select camera:';
  cameraSelectContainer.appendChild(cameraSelectLabel);

  const cameraSelect = document.createElement('select');
  cameraSelect.id = 'camera-select';
  cameraSelect.className = 'w-full px-3 py-2 border rounded-lg text-sm';
  cameraSelectContainer.appendChild(cameraSelect);

  // Status message
  const statusMessage = document.createElement('p');
  statusMessage.id = 'qr-status';
  statusMessage.className = 'text-sm mb-2 h-6 text-gray-600';
  statusMessage.textContent = 'Position QR code within the frame';

  scannerContainer.appendChild(cameraContainer);
  scannerContainer.appendChild(cameraSelectContainer);
  scannerContainer.appendChild(statusMessage);

  // GPS status below camera feed (unobtrusive)
  const gpsStatusContainer = document.createElement('div');
  gpsStatusContainer.className = 'mt-2 flex justify-center';
  gpsStatusContainer.appendChild(createGPSStatusIndicator());
  scannerContainer.appendChild(gpsStatusContainer);

  // Fallback manual input
  const manualInputContainer = document.createElement('div');
  manualInputContainer.className = 'mt-4 pt-4 border-t border-gray-200';

  const manualInputTitle = document.createElement('p');
  manualInputTitle.className = 'text-sm font-medium text-gray-700 mb-2';
  manualInputTitle.textContent = 'Or enter QR code manually:';
  manualInputContainer.appendChild(manualInputTitle);

  const inputContainer = document.createElement('div');
  inputContainer.className = 'flex space-x-2';

  const input = document.createElement('input');
  input.type = 'text';
  input.id = 'manual-qr-input';
  input.className = 'flex-1 px-3 py-2 border rounded-lg text-sm';
  input.placeholder = 'Enter QR code value';
  inputContainer.appendChild(input);

  const submitButton = UIBuilder.createButton('Submit', function() {
    const qrCode = input.value.trim();
    if (!qrCode) {
      setStatusMessage('Please enter a QR code value', 'error');
      return;
    }

    // Determine context based on current page
    const context = appState.page === 'qrAssignment' ? 'assignment' : 'scan';
    handleQRCode(qrCode, context);
  }, 'bg-purple-600 text-white py-2 px-4 rounded-lg text-sm');
  inputContainer.appendChild(submitButton);

  manualInputContainer.appendChild(inputContainer);
  scannerContainer.appendChild(manualInputContainer);
  container.appendChild(scannerContainer);

  // Action buttons
  const actionsContainer = document.createElement('div');
  actionsContainer.className = 'flex gap-4';

  const cancelButton = UIBuilder.createButton('Cancel', function() {
    // Stop camera before navigating away
    stopQRScanner();

    // Different return destinations based on context
    if (appState.page === 'qrAssignment') {
      navigateTo('hostPanel');
    } else if (authState.isHost) {
      navigateTo('hostPanel');
    } else if (authState.hasGame) {
      navigateTo('gameView');
    } else {
      navigateTo('landing');
    }
  }, 'flex-1 bg-gray-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-gray-700');
  actionsContainer.appendChild(cancelButton);

  container.appendChild(actionsContainer);

  // Setup function to be called after rendering. Skipped while a detected
  // code is still being handled, so the camera doesn't come back up and
  // re-detect the code the phone is pointed at.
  if (!qrHandlingInFlight) {
    scannerInitTimer = setTimeout(function () {
      scannerInitTimer = null;
      initQRScanner();
    }, 100);
  }

  // Helper function to set status message with optional styling
  function setStatusMessage(message, type = 'info') {
    const statusElem = document.getElementById('qr-status');
    if (!statusElem) return;

    statusElem.textContent = message;

    // Reset classes
    statusElem.className = 'text-sm mb-2 h-6';

    // Apply appropriate styling
    if (type === 'error') {
      statusElem.className += ' text-red-600';
    } else if (type === 'success') {
      statusElem.className += ' text-green-600';
    } else {
      statusElem.className += ' text-gray-600';
    }
  }

  // Initialize the QR scanner
  async function initQRScanner() {
    try {
      // Get list of video devices
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');

      // Populate camera selection dropdown
      const cameraSelect = document.getElementById('camera-select');
      if (cameraSelect) {
        cameraSelect.innerHTML = '';

        videoDevices.forEach(device => {
          const option = document.createElement('option');
          option.value = device.deviceId;
          option.text = device.label || `Camera ${cameraSelect.options.length + 1}`;
          cameraSelect.appendChild(option);
        });

        // Select back camera by default if available
        const backCamera = videoDevices.find(device =>
          device.label.toLowerCase().includes('back') ||
          device.label.toLowerCase().includes('rear')
        );

        if (backCamera) {
          cameraSelect.value = backCamera.deviceId;
          activeDeviceId = backCamera.deviceId;
        }

        // Handle camera selection change
        cameraSelect.addEventListener('change', function () {
          activeDeviceId = this.value;
          startCamera(activeDeviceId);
        });
      }

      // Start camera with selected device
      startCamera(activeDeviceId);

    } catch (error) {
      console.error('Error initializing camera:', error);
      setStatusMessage('Error accessing camera: ' + error.message, 'error');

      // Hide loading indicator
      const loadingElem = document.getElementById('camera-loading');
      if (loadingElem) loadingElem.style.display = 'none';
    }
  }

  // Start camera with specific device ID
  async function startCamera(deviceId) {
    try {
      // Stop any existing stream
      stopQRScanner();

      // Claimed after the stop above bumped it, so a later start can be told
      // apart from this one while the permission prompt is still pending
      const generation = scannerGeneration;

      // Show loading indicator
      const loadingElem = document.getElementById('camera-loading');
      if (loadingElem) loadingElem.style.display = 'flex';

      // Set up camera constraints
      const constraints = {
        video: {
          facingMode: 'environment', // Prefer back camera
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      // Use specific device if provided
      if (deviceId) {
        constraints.video.deviceId = { exact: deviceId };
      }

      // A browser without BarcodeDetector (Safari, for one) scans with jsQR.
      // Fetch it while the camera starts - and while the player answers the
      // permission prompt - rather than only once the video is running.
      if (!('BarcodeDetector' in window)) {
        loadJsQRLibrary().catch(() => {});
      }

      // Get camera stream
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      // Something else started or stopped the scanner while this was pending:
      // this stream is already orphaned, so shut it down rather than leaving
      // it running behind the one that replaced it
      if (generation !== scannerGeneration) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      videoStream = stream;

      // Connect stream to video element
      const videoElement = document.getElementById('qr-video');
      if (videoElement) {
        videoElement.srcObject = videoStream;
        videoElement.play();

        // Wait for video to be ready
        videoElement.onloadedmetadata = function () {
          // Hide loading indicator
          if (loadingElem) loadingElem.style.display = 'none';

          // Start scanning
          startScanning();
        };
      }
    } catch (error) {
      console.error('Error starting camera:', error);
      setStatusMessage('Error starting camera: ' + error.message, 'error');

      // Hide loading indicator
      const loadingElem = document.getElementById('camera-loading');
      if (loadingElem) loadingElem.style.display = 'none';
    }
  }

  // Start QR code scanning. The loop claims a generation so that a scanner
  // from an earlier render of this page stops instead of scanning alongside
  // this one.
  function startScanning() {
    scanning = true;
    const generation = ++scannerGeneration;

    // Check if BarcodeDetector API is available
    if ('BarcodeDetector' in window) {
      scanWithBarcodeDetector(generation);
    } else {
      // Load jsQR library if BarcodeDetector is not available
      loadJsQR(generation);
    }
  }

  // Scan using the BarcodeDetector API
  async function scanWithBarcodeDetector(generation) {
    try {
      const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });

      const videoElement = document.getElementById('qr-video');

      if (!videoElement) return;

      const scanFrame = async () => {
        if (!scanning || generation !== scannerGeneration) return;

        if (videoElement.readyState === videoElement.HAVE_ENOUGH_DATA) {
          try {
            // Detect QR codes in the current frame. The detector reads the
            // video directly - copying each frame to a canvas first cost a
            // full-resolution draw per frame for nothing.
            const barcodes = await barcodeDetector.detect(videoElement);

            if (barcodes.length > 0) {
              // QR code found
              const qrCode = barcodes[0].rawValue;

              // Give visual feedback
              setStatusMessage('QR Code detected!', 'success');

              // Stop scanning and handle the QR code
              handleDetectedQRCode(qrCode);
              return;
            }
          } catch (err) {
            console.error('Barcode detection error:', err);
          }
        }

        // Continue scanning
        requestAnimationFrame(scanFrame);
      };

      scanFrame();

    } catch (error) {
      console.error('BarcodeDetector error:', error);
      // Fall back to jsQR
      loadJsQR(generation);
    }
  }

  // Load the jsQR library and scan with it
  function loadJsQR(generation) {
    // Check if jsQR is already loaded
    if (window.jsQR) {
      scanWithJsQR(generation);
      return;
    }

    setStatusMessage('Loading QR scanner...');

    loadJsQRLibrary().then(
      () => scanWithJsQR(generation),
      () => setStatusMessage('Failed to load QR scanner library', 'error')
    );
  }

  // jsQR decodes on the main thread, so a full 1280x720 frame on every
  // animation frame kept the phone busy enough to make the page stutter. A
  // frame no larger than this is plenty for a code held up to the camera, and
  // a few scans a second finds one as quickly as a person can steady it.
  const JSQR_MAX_FRAME_SIZE = 800;
  const JSQR_SCAN_INTERVAL_MS = 100;

  // Scan using the jsQR library
  function scanWithJsQR(generation) {
    const videoElement = document.getElementById('qr-video');
    const canvasElement = document.getElementById('qr-canvas');

    if (!videoElement || !canvasElement) return;

    // Read back on every scan, so ask for a canvas kept in CPU memory
    const context = canvasElement.getContext('2d', { willReadFrequently: true });
    let lastScan = 0;

    const scanFrame = (now) => {
      if (!scanning || generation !== scannerGeneration) return;

      if (now - lastScan < JSQR_SCAN_INTERVAL_MS) {
        requestAnimationFrame(scanFrame);
        return;
      }
      lastScan = now;

      if (videoElement.readyState === videoElement.HAVE_ENOUGH_DATA) {
        // Scale the frame down to fit, keeping its shape
        const scale = Math.min(1, JSQR_MAX_FRAME_SIZE /
          Math.max(videoElement.videoWidth, videoElement.videoHeight));
        const width = Math.round(videoElement.videoWidth * scale);
        const height = Math.round(videoElement.videoHeight * scale);

        // Resizing a canvas reallocates it, so only when the size changes
        if (canvasElement.width !== width || canvasElement.height !== height) {
          canvasElement.width = width;
          canvasElement.height = height;
        }

        // Draw video frame to canvas
        context.drawImage(videoElement, 0, 0, width, height);

        // Get image data from canvas
        const imageData = context.getImageData(0, 0, canvasElement.width, canvasElement.height);

        // Scan for QR code
        const code = window.jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code) {
          // QR code found
          const qrCode = code.data;

          // Give visual feedback
          setStatusMessage('QR Code detected!', 'success');

          // Stop scanning and handle the QR code
          handleDetectedQRCode(qrCode);
          return;
        }
      }

      // Continue scanning
      requestAnimationFrame(scanFrame);
    };

    // Through requestAnimationFrame, so the first call has a timestamp too
    requestAnimationFrame(scanFrame);
  }

  return container;
}

// The jsQR library, fetched once however many scanners ask for it
let jsQRLibraryPromise = null;

function loadJsQRLibrary() {
  if (window.jsQR) return Promise.resolve();

  if (!jsQRLibraryPromise) {
    jsQRLibraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = window.assetUrl('/libs/jsQR.js');
      script.onload = resolve;
      script.onerror = () => {
        // Let the next scanner try again
        jsQRLibraryPromise = null;
        script.remove();
        reject(new Error('Failed to load QR scanner library'));
      };
      document.head.appendChild(script);
    });
  }

  return jsQRLibraryPromise;
}

// =============================================================================
// MAP FUNCTIONALITY
// =============================================================================

let gameMapInstance = null;

// Helper function to map Tailwind colors to hex for Leaflet
function getHexColorForTailwind(tailwindColorClass) {
  const colorMap = {
    'bg-red-500': '#ef4444',
    'bg-blue-500': '#3b82f6',
    'bg-green-500': '#22c55e',
    'bg-yellow-500': '#eab308',
    'bg-purple-500': '#a855f7',
    'bg-orange-500': '#ed8936',
    'bg-pink-500': '#ec4899',
    'bg-indigo-500': '#6366f1',
    'bg-teal-500': '#14b8a6',
    'bg-gray-400': '#9ca3af', // A slightly different gray for uncaptured
    'bg-gray-500': '#6b7280'  // Default if color not in map
  };
  return colorMap[tailwindColorClass] || colorMap['bg-gray-500'];
}

function initGameMap() {
  const mapElement = document.getElementById('map-container');
  if (!mapElement) {
    console.error('Map container (map-container) not found.');
    return;
  }

  // Check if there are bases to display
  if (!appState.gameData.bases || appState.gameData.bases.length === 0) {
    mapElement.innerHTML = `<div class="flex items-center justify-center h-full text-gray-600">No bases to display on the map.</div>`;
    return;
  }

  // Clean up existing map instance if it exists
  if (gameMapInstance) {
    try {
      gameMapInstance.remove();
    } catch (e) {
      console.warn('Error removing existing map:', e);
    }
    gameMapInstance = null;
  }

  // Always initialize a new map instance
  gameMapInstance = L.map(mapElement);

  // Add OpenStreetMap tile layer
  // One host, not the a/b/c subdomains: OpenStreetMap serves tiles over
  // HTTP/2, where one connection carries every tile, and each extra host is
  // another DNS lookup and TLS handshake on the phone's mobile data
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(gameMapInstance);

  // Initialize empty markers array
  gameMapInstance.baseMarkers = [];

  addRecenterControl(gameMapInstance);

  // Create or update all markers
  updateMapMarkers();
  updateOwnPositionMarker();
  updatePlayerPositionMarkers();

  // Hosts see where their players were last seen; keep it refreshed
  if (getAuthState().isHost && appState.gameData.id && showPlayerPositions()) {
    startPlayerPositionPolling();
  }

  // Set initial view
  const latLngs = [];
  appState.gameData.bases.forEach(base => {
    if (typeof base.lat === 'number' && typeof base.lng === 'number') {
      latLngs.push([base.lat, base.lng]);
    }
  });

  if (latLngs.length > 0) {
    const bounds = L.latLngBounds(latLngs);
    gameMapInstance.fitBounds(bounds.pad(0.2));
  } else {
    gameMapInstance.setView([55.94763, -3.16202], 16);
    mapElement.innerHTML = `<div class="flex items-center justify-center h-full text-gray-600">No valid bases to display on the map.</div>`;
  }
}

// A Leaflet control button that jumps the map back to the player's current
// GPS position - lets a player who has panned/zoomed away from the game
// area find their way back without hunting for the bases themselves.
function addRecenterControl(mapInstance) {
  const RecenterControl = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      const button = L.DomUtil.create('button', 'leaflet-bar');
      button.type = 'button';
      button.title = 'Recenter on my location';
      button.setAttribute('aria-label', 'Recenter on my location');
      button.style.width = '34px';
      button.style.height = '34px';
      button.style.cursor = 'pointer';
      button.style.display = 'flex';
      button.style.alignItems = 'center';
      button.style.justifyContent = 'center';
      button.style.backgroundColor = '#ffffff';
      button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path></svg>`;

      L.DomEvent.disableClickPropagation(button);
      L.DomEvent.on(button, 'click', function () {
        recenterMapOnPlayer(mapInstance);
      });

      return button;
    }
  });

  mapInstance.addControl(new RecenterControl());
}

function recenterMapOnPlayer(mapInstance) {
  const position = appState.gps.currentPosition;
  if (!position) {
    if (window.showNotification) {
      window.showNotification('Still waiting for a GPS fix - move to an open area and try again.', 'error');
    }
    return;
  }

  mapInstance.setView([position.latitude, position.longitude], Math.max(mapInstance.getZoom(), 17));
}

function updateMapMarkers() {
  if (!gameMapInstance) {
    console.warn('Map instance not found in updateMapMarkers. Map may not be initialised.');

    // Try to initialise the map if we're on the game view page
    if (appState.page === 'gameView' && document.getElementById('map-container')) {
      console.log('Attempting to initialise map from updateMapMarkers');
      initGameMap();
      return; // initGameMap will call updateMapMarkers again
    }
    return;
  }

  // Initialise markers array if it doesn't exist
  if (!gameMapInstance.baseMarkers) {
    gameMapInstance.baseMarkers = [];
  }

  // If no bases, clear all markers and return
  if (!appState.gameData.bases || appState.gameData.bases.length === 0) {
    gameMapInstance.baseMarkers.forEach(marker => {
      gameMapInstance.removeLayer(marker);
    });
    gameMapInstance.baseMarkers = [];
    return;
  }

  const captureRadius = appState.gameData.settings?.capture_radius_meters || 15;
  
  // Deleted bases are only shown to hosts who have the toggle enabled
  const authState = getAuthState();
  const showDeleted = authState.isHost && localStorage.getItem('showDeletedBases') === 'true';

  // Track which bases we've processed
  const processedBaseIds = new Set();
  const markersByBaseId = new Map(
    gameMapInstance.baseMarkers.map(marker => [marker.baseId, marker])
  );

  const bonusRoundActive = appState.gameData.status === 'bonus';

  // Update or create markers for current bases
  appState.gameData.bases.forEach(base => {
    if (base.deleted_at && !showDeleted) {
      return;
    }

    // Bonus round: a collected or checked-in base has physically left its
    // location, so it comes off the map to stop others hunting for it
    // (returnedAt without collectedBy means the host scanned in a base that
    // was never collected properly)
    if (bonusRoundActive && (base.collectedBy || base.returnedAt)) {
      return;
    }

    if (typeof base.lat !== 'number' || typeof base.lng !== 'number') {
      console.warn('Base has invalid coordinates:', base.name, base.lat, base.lng);
      return;
    }

    processedBaseIds.add(base.id);
    const latLng = [base.lat, base.lng];

    // Find existing marker for this base
    let existingMarker = markersByBaseId.get(base.id);

    // Determine marker colour and popup content
    let markerColor;
    let popupContent;
    const quizEnabled = !!(appState.gameData.settings && appState.gameData.settings.quiz_enabled);
    const shieldLine = quizEnabled ? `<br>Shield: ${base.shield || 0}` : '';

    if (bonusRoundActive && !base.deleted_at) {
      // Uncollected base during the bonus round: shown neutral and up for grabs
      const perBase = appState.gameData.settings?.bonus_points_per_base;
      markerColor = getHexColorForTailwind('bg-yellow-500');
      popupContent = `<strong>${base.name}</strong><br>Scan to collect${perBase ? ` (+${perBase} pts)` : ''}`;
    } else if (base.deleted_at) {
      // Deleted base (only shown for hosts with toggle on)
      markerColor = '#6b7280'; // Gray
      popupContent = `<strong><s>${base.name}</s></strong><br><span style="color: red;">DELETED</span>`;
    } else if (base.ownedBy) {
      // Active base with owner
      const owningTeam = appState.gameData.teams.find(t => t.id === base.ownedBy);
      if (owningTeam) {
        markerColor = getHexColorForTailwind(owningTeam.color);
        popupContent = `<strong>${base.name}</strong><br>Owner: ${owningTeam.name}${shieldLine}`;
      } else {
        markerColor = getHexColorForTailwind('bg-gray-400');
        popupContent = `<strong>${base.name}</strong><br>Owner: Unknown Team${shieldLine}`;
      }
    } else {
      // Active base without owner
      markerColor = getHexColorForTailwind('bg-gray-400');
      const uncapturedLabel = quizEnabled ? 'Neutral' : 'Uncaptured';
      popupContent = `<strong>${base.name}</strong><br>${uncapturedLabel}${shieldLine}`;
    }

    if (existingMarker) {
      // Update existing marker
      existingMarker.setLatLng(latLng);
      existingMarker.setRadius(captureRadius); // This works for L.circle
      existingMarker.setStyle({
        fillColor: markerColor,
        color: base.deleted_at ? '#6b7280' : '#000000',
        weight: 2,
        opacity: base.deleted_at ? 0.5 : 1,
        fillOpacity: base.deleted_at ? 0.3 : 0.6
      });
      existingMarker.getPopup().setContent(popupContent);
    } else {
      // Create new marker using L.circle to show actual radius in metres
      const circleMarker = L.circle(latLng, {
        radius: captureRadius, // radius in metres
        fillColor: markerColor,
        color: base.deleted_at ? '#6b7280' : '#000000',
        weight: 2,
        opacity: base.deleted_at ? 0.5 : 1,
        fillOpacity: base.deleted_at ? 0.3 : 0.6
      }).addTo(gameMapInstance);

      circleMarker.bindPopup(popupContent);
      circleMarker.baseId = base.id;
      gameMapInstance.baseMarkers.push(circleMarker);
    }
  });

  // Remove markers for bases that no longer exist or shouldn't be shown
  gameMapInstance.baseMarkers = gameMapInstance.baseMarkers.filter(marker => {
    if (!processedBaseIds.has(marker.baseId)) {
      // Base no longer exists or shouldn't be shown, remove marker
      gameMapInstance.removeLayer(marker);
      return false;
    }
    return true;
  });
}

// =============================================================================
// POSITION MARKERS - YOU AND (FOR HOSTS) YOUR PLAYERS
// =============================================================================

// The viewer's own position: a black arrowhead pointing the way they are
// travelling, or a black dot while the heading is still unknown (phones only
// report a heading once you are moving)
function createOwnPositionIcon(heading) {
  const hasHeading = typeof heading === 'number' && !isNaN(heading);

  const shape = hasHeading
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24"
         style="transform: rotate(${heading}deg); transform-origin: 50% 50%;">
         <path d="M12 2 L20 21 L12 16 L4 21 Z" fill="#000000" stroke="#ffffff"
               stroke-width="1.5" stroke-linejoin="round"/>
       </svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24">
         <circle cx="12" cy="12" r="7" fill="#000000" stroke="#ffffff" stroke-width="2"/>
       </svg>`;

  return L.divIcon({
    className: 'own-position-marker',
    html: shape,
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
}

// Draw (or move, or remove) the arrowhead showing where the viewer is
function updateOwnPositionMarker() {
  if (!gameMapInstance) return;

  const position = appState.gps.currentPosition;

  // No fix (yet, or any more) - take the marker off the map
  if (!position) {
    if (gameMapInstance.ownPositionMarker) {
      gameMapInstance.removeLayer(gameMapInstance.ownPositionMarker);
      gameMapInstance.ownPositionMarker = null;
    }
    return;
  }

  const latLng = [position.latitude, position.longitude];
  const heading = appState.gps.heading;
  const accuracy = appState.gps.accuracy;
  const popupContent = `<strong>You are here</strong>` +
    (typeof accuracy === 'number' ? `<br>Accuracy: ±${accuracy.toFixed(0)}m` : '') +
    (typeof heading === 'number' && !isNaN(heading) ? '' : '<br>Start moving to show your direction');

  // Rounded to whole degrees: a sub-degree change is not visible, and each
  // setIcon replaces the marker's DOM element
  const iconKey = typeof heading === 'number' && !isNaN(heading) ? Math.round(heading) : 'none';

  if (gameMapInstance.ownPositionMarker) {
    const marker = gameMapInstance.ownPositionMarker;
    marker.setLatLng(latLng);
    if (marker.iconKey !== iconKey) {
      marker.setIcon(createOwnPositionIcon(heading));
      marker.iconKey = iconKey;
    }
    if (marker.popupContent !== popupContent) {
      marker.getPopup().setContent(popupContent);
      marker.popupContent = popupContent;
    }
    return;
  }

  const marker = L.marker(latLng, {
    icon: createOwnPositionIcon(heading),
    // Above the base circles, so the player can always find themselves
    zIndexOffset: 1000,
    interactive: true
  }).addTo(gameMapInstance);

  marker.bindPopup(popupContent);
  marker.iconKey = iconKey;
  marker.popupContent = popupContent;
  gameMapInstance.ownPositionMarker = marker;
}

// "just now" / "3 mins ago" for a unix timestamp in seconds
function formatTimeSince(timestamp) {
  if (!timestamp) return 'unknown';

  const seconds = Math.max(0, Math.floor(Date.now() / 1000) - timestamp);
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'} ago`;
}

// Popup for a player's dot, on the host's map. Built as DOM nodes rather than
// an HTML string, so nothing in the data can be read as markup.
function buildPlayerPopup(entry) {
  const container = document.createElement('div');

  const name = document.createElement('strong');
  name.textContent = entry.playerName;
  container.appendChild(name);
  container.appendChild(document.createElement('br'));

  const team = document.createElement('span');
  team.textContent = entry.teamName;
  container.appendChild(team);
  container.appendChild(document.createElement('br'));

  const lastSeen = document.createElement('span');
  lastSeen.textContent = `Last seen ${formatTimeSince(entry.timestamp)}`;
  container.appendChild(lastSeen);

  return container;
}

// A position older than this is drawn faded - the player has probably lost
// signal, closed the app, or stopped playing
const STALE_POSITION_SECONDS = 300;

// A player is a small pin standing at a point, rather than another filled
// circle: bases are areas on this map, so shape - not colour or size - is what
// tells the two apart at a glance. Kept deliberately small so a crowd of
// players doesn't swamp the bases underneath.
const PLAYER_PIN_WIDTH = 15;
const PLAYER_PIN_HEIGHT = 20;

function createPlayerPinIcon(teamColor, stale) {
  const fill = getHexColorForTailwind(teamColor);

  return L.divIcon({
    className: 'player-position-marker',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${PLAYER_PIN_WIDTH}"
        height="${PLAYER_PIN_HEIGHT}" viewBox="0 0 24 32"
        style="opacity: ${stale ? 0.45 : 1};">
        <path d="M12 1.5c-5.8 0-10.5 4.7-10.5 10.5 0 7.5 10.5 18.5 10.5 18.5S22.5 19.5 22.5 12c0-5.8-4.7-10.5-10.5-10.5z"
              fill="${fill}" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="3.5" fill="#ffffff"/>
      </svg>`,
    iconSize: [PLAYER_PIN_WIDTH, PLAYER_PIN_HEIGHT],
    // Anchored at the tip of the pin, which is the position itself
    iconAnchor: [PLAYER_PIN_WIDTH / 2, PLAYER_PIN_HEIGHT]
  });
}

// Whether the host has player pins switched on (default: shown)
function showPlayerPositions() {
  return localStorage.getItem('showPlayerPositions') !== 'false';
}

// Host view: each player's last known position, in their team's colour.
// Players never see these - the server only serves them to the game's host.
function updatePlayerPositionMarkers() {
  if (!gameMapInstance) return;

  if (!gameMapInstance.playerPositionMarkers) {
    gameMapInstance.playerPositionMarkers = [];
  }

  const authState = getAuthState();
  const show = authState.isHost && showPlayerPositions();
  const positions = (show && appState.playerPositions) ? appState.playerPositions : [];
  const seenPlayerIds = new Set();
  const markersByPlayerId = new Map(
    gameMapInstance.playerPositionMarkers.map(marker => [marker.playerId, marker])
  );

  positions.forEach(entry => {
    if (typeof entry.lat !== 'number' || typeof entry.lng !== 'number') return;

    seenPlayerIds.add(entry.playerId);

    const latLng = [entry.lat, entry.lng];
    const stale = !entry.timestamp ||
      (Math.floor(Date.now() / 1000) - entry.timestamp) > STALE_POSITION_SECONDS;
    const popupContent = buildPlayerPopup(entry);

    const existingMarker = markersByPlayerId.get(entry.playerId);
    // setIcon replaces the pin's DOM element, so only when it looks different
    const iconKey = `${entry.teamColor}|${stale}`;

    if (existingMarker) {
      existingMarker.setLatLng(latLng);
      if (existingMarker.iconKey !== iconKey) {
        existingMarker.setIcon(createPlayerPinIcon(entry.teamColor, stale));
        existingMarker.iconKey = iconKey;
      }
      existingMarker.getPopup().setContent(popupContent);
    } else {
      const marker = L.marker(latLng, {
        icon: createPlayerPinIcon(entry.teamColor, stale),
        // Above the base circles, but below the viewer's own arrowhead
        zIndexOffset: 500
      }).addTo(gameMapInstance);

      marker.bindPopup(popupContent);
      marker.playerId = entry.playerId;
      marker.iconKey = iconKey;
      gameMapInstance.playerPositionMarkers.push(marker);
    }
  });

  // Drop markers for players who no longer have a shared position (or all of
  // them, when the host has switched the pins off)
  gameMapInstance.playerPositionMarkers = gameMapInstance.playerPositionMarkers.filter(marker => {
    if (!seenPlayerIds.has(marker.playerId)) {
      gameMapInstance.removeLayer(marker);
      return false;
    }
    return true;
  });
}

// Keep the bonus banner's remaining-base count current between full renders
function updateBonusBanner() {
  const remainingElement = document.getElementById('bonus-remaining-count');
  if (!remainingElement || appState.gameData.status !== 'bonus') return;

  const remaining = (appState.gameData.bases || [])
    .filter(base => !base.deleted_at && !base.collectedBy && !base.returnedAt).length;
  remainingElement.textContent = `${remaining} base${remaining === 1 ? '' : 's'} still out there.`;
}

function updateScoreboard() {
  const scoreboardContainer = document.querySelector('#scoreboard-container');
  if (!scoreboardContainer) {
    console.warn('Scoreboard container not found for update');
    return;
  }

  // Clear existing content
  scoreboardContainer.innerHTML = '';

  if (appState.gameData.teams && appState.gameData.teams.length > 0) {
    const sortedTeams = [].concat(appState.gameData.teams).sort(function (a, b) {
      return (b.score || 0) - (a.score || 0);
    });

    sortedTeams.forEach(function (team) {
      const teamRow = document.createElement('div');
      teamRow.className = 'flex justify-between py-2 border-b last:border-b-0';

      const teamNameContainer = document.createElement('div');
      teamNameContainer.className = 'flex items-center';

      const teamColorDiv = document.createElement('div');
      teamColorDiv.className = 'w-4 h-4 rounded-full ' + team.color + ' mr-2';
      teamNameContainer.appendChild(teamColorDiv);

      const teamNameSpan = document.createElement('span');
      teamNameSpan.className = 'font-medium';
      teamNameSpan.textContent = team.name;
      teamNameContainer.appendChild(teamNameSpan);

      teamRow.appendChild(teamNameContainer);

      const teamScoreSpan = document.createElement('span');
      teamScoreSpan.className = 'font-bold';
      teamScoreSpan.textContent = (team.score || 0) + ' pts';
      teamRow.appendChild(teamScoreSpan);

      scoreboardContainer.appendChild(teamRow);
    });
  } else {
    const noTeams = document.createElement('p');
    noTeams.className = 'text-center text-gray-600';
    noTeams.textContent = 'No teams available';
    scoreboardContainer.appendChild(noTeams);
  }
}

// =============================================================================
// MAIN RENDER FUNCTION
// =============================================================================

// Main render function
function renderApp() {
  console.log('Rendering app, current page:', appState.page);

  // Render loop protection. A render requested while one is in progress is
  // not dropped — it runs again once the current render finishes, so the
  // final app state always ends up on screen.
  if (window.renderingInProgress) {
      console.warn('Render already in progress, queuing a follow-up render');
      window.renderQueued = true;
      return;
  }
  window.renderingInProgress = true;

  try{
    // Build the new UI off-DOM and only swap it in once complete, so an
    // exception partway through can't leave the page blank
    const newContent = document.createDocumentFragment();

    // Add header
    const header = document.createElement('header');
    header.className = 'bg-purple-600 text-white p-4 shadow-md relative';

    // Create a container for the header content
    const headerContent = document.createElement('div');
    headerContent.className = 'flex justify-between items-start';

    // Left side: Title and status
    const leftSection = document.createElement('div');
    leftSection.className = 'flex-1';

    const title = document.createElement('h1');
    title.className = 'text-2xl font-bold';
    title.textContent = appState.gameData.name || 'QR Conquest';
    leftSection.appendChild(title);

    // Create status section in header
    if (appState.gameData.status && appState.gameData.status !== '') {
      const statusDiv = document.createElement('div');
      statusDiv.className = 'flex justify-between items-center mt-1';

      const statusText = document.createElement('p');
      statusText.id = 'game-status-text';

      // Use the shared function for initial setup
      const needsTimer = updateGameStatusText(statusText);
      statusDiv.appendChild(statusText);

      // Always show team info if player is on a team, and the name the
      // server gave them - it is what a host will call them by
      if (appState.gameData.currentTeam) {
        const teamText = document.createElement('p');
        teamText.className = 'text-sm';
        const playerName = getAuthState().playerName;
        const teamName = getTeamName(appState.gameData.currentTeam);
        teamText.textContent = playerName
          ? `${playerName} - ${teamName}`
          : 'Team: ' + teamName;
        statusDiv.appendChild(teamText);
      }

      leftSection.appendChild(statusDiv);

      // Start timer if needed
      if (needsTimer) {
        startHeaderTimer();
      }
    }

    headerContent.appendChild(leftSection);

    // Right side: messages, and the menu
    const rightSection = document.createElement('div');
    rightSection.className = 'flex items-center';

    // Show different buttons based on context
    if (appState.page.startsWith('siteAdmin')) {
      // If we're in site admin pages, show a label
      const adminBadge = document.createElement('div');
      adminBadge.className = 'bg-purple-800 text-white py-1 px-3 rounded-lg text-sm';
      adminBadge.textContent = 'Site Admin';
      rightSection.appendChild(adminBadge);
    } else {
      // Host announcements, sent by the host and read by the players
      if (getAnnouncementRole()) {
        rightSection.appendChild(createAnnouncementButton());
      }

      // Everything role-based - the host menu, site administration - is behind
      // this one button now, rather than a button here and a link in the footer
      rightSection.appendChild(createAppMenuButton());
    }
    headerContent.appendChild(rightSection);
    header.appendChild(headerContent);

    newContent.appendChild(header);

    // Main content container
    const main = document.createElement('main');
    main.className = 'p-4';

    // Show loading screen if loading
    if (appState.loading) {
      main.appendChild(renderLoadingScreen());
    }
    // Show error screen if error
    else if (appState.error) {
      main.appendChild(renderErrorScreen());
    }
    // Render the current page
    else {
      switch (appState.page) {
        case 'landing':
          main.appendChild(renderLandingPage());
          break;
        case 'gameView':
          main.appendChild(renderGameView());
          break;
        case 'hostPanel':
          main.appendChild(renderHostPanel());
          break;
        case 'questionBank':
          main.appendChild(renderQuestionBankPage());
          break;
        case 'scanQR':
          main.appendChild(renderQRScanner());
          break;
        case 'baseView':
          main.appendChild(renderBaseView());
          break;
        case 'results':
          main.appendChild(renderResultsPage());
          break;
        case 'qrAssignment':
          main.appendChild(renderQRAssignmentPage());
          break;
        case 'playerRegistration':
          main.appendChild(renderPlayerRegistrationPage());
          break;
        case 'siteAdminLogin':
          main.appendChild(renderSiteAdminLogin());
          break;
        case 'siteAdminPanel':
          main.appendChild(renderSiteAdminPanel());
          break;
        default:
          main.appendChild(renderLandingPage());
      }
    }

    newContent.appendChild(main);

    // Add footer
    const footer = document.createElement('footer');
    footer.className = 'bg-gray-200 px-4 py-3 text-center text-gray-600';

    // One centred line. Site administration has moved into the header menu,
    // leaving the copyright and the two links a player, a parent or a regulator
    // should not have to hunt for. Both are in the menu as well, for a page
    // long enough that this is below the fold
    const footerContent = document.createElement('div');
    footerContent.className = 'flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-xs';

    const copyright = document.createElement('span');
    copyright.className = 'text-gray-500';
    copyright.textContent = 'QR Conquest © 2025';
    footerContent.appendChild(copyright);

    const linkClass = 'text-gray-500 hover:text-gray-700 underline';

    // Always available, so a player or a parent can read what the game does
    // with a location long after the join page has gone
    footerContent.appendChild(createFooterSeparator());
    footerContent.appendChild(createPrivacyNoticeLink(linkClass));

    // Only shown when this deployment has published a contact address
    if (getAbuseContact()) {
      footerContent.appendChild(createFooterSeparator());
      footerContent.appendChild(createAbuseReportLink(linkClass));
    }

    footer.appendChild(footerContent);
    newContent.appendChild(footer);

    // Swap in the fully built UI
    elements.root.innerHTML = '';
    elements.root.appendChild(newContent);
  } finally {
    // Always clear the render lock
    window.renderingInProgress = false;

    // Run any render that was requested while this one was in progress.
    // Scheduled as a task (not run synchronously) to preserve the loop
    // protection this lock exists for.
    if (window.renderQueued) {
      window.renderQueued = false;
      setTimeout(renderApp, 0);
    }
  }
}

// Function to handle host button click
function handleHostButtonClick() {
  // Check if user is already authenticated as a host
  const authState = getAuthState();
  if (authState.isHost) {
    // If already a host, navigate to host panel
    navigateTo('hostPanel');
  } else {
    // If not a host, show scan prompt
    showHostScanPrompt();
  }
}

function showHostScanPrompt() {
  const modal = UIBuilder.createModal({
    title: 'Host Authentication',
    content: UIBuilder.createElement('p', {
      className: 'mb-4 text-gray-600',
      textContent: 'Scan your host QR code to access the game management features.'
    }),
    actions: [
      {
        text: 'Scan Host QR Code',
        onClick: () => {
          modal.close();
          navigateTo('scanQR');
        },
        className: 'bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors',
        icon: 'qr-code'
      },
      {
        text: 'Cancel',
        onClick: () => modal.close(),
        className: 'bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
      }
    ]
  });

  document.body.appendChild(modal);
}

// Helper function to format time duration
function formatTimeRemaining(seconds) {
  if (seconds <= 0) return null;

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else {
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}

// Function to update game status text (used for both initial render and timer updates)
function updateGameStatusText(statusElement) {
  if (!statusElement || !appState.gameData.status) return false;

  const now = Math.floor(Date.now() / 1000);
  let needsTimer = false;

  if (appState.gameData.status === 'setup') {
    const autoStartTime = appState.gameData.settings?.auto_start_time;

    if (autoStartTime) {
      const timeUntilStart = autoStartTime - now;
      const timeString = formatTimeRemaining(timeUntilStart);

      if (timeString) {
        statusElement.textContent = `Game starts in ${timeString}`;
        needsTimer = true;
      } else {
        statusElement.textContent = 'Game should start now';
        if (appState.gameData.id) {
          fetchGameData(appState.gameData.id);
        }
      }
    } else {
      statusElement.textContent = 'Game setup';
      statusElement.className = 'text-sm';
    }

  } else if (appState.gameData.status === 'active') {
    const endTime = appState.gameData.settings?.calculated_end_time;

    if (endTime) {
      const remaining = endTime - now;
      const timeString = formatTimeRemaining(remaining);

      if (timeString) {
        statusElement.textContent = `Game in progress • ${timeString} remaining`;
        needsTimer = true;
      } else {
        statusElement.textContent = 'Game ended';
        if (appState.gameData.id) {
          fetchGameData(appState.gameData.id);
        }
      }
    } else {
      statusElement.textContent = 'Game in progress';
      statusElement.className = 'text-sm';
    }

  } else if (appState.gameData.status === 'bonus') {
    statusElement.textContent = 'Bonus round • collect the bases!';
    statusElement.className = 'text-sm font-semibold text-yellow-200';
  } else if (appState.gameData.status === 'ended') {
    statusElement.textContent = 'Game ended';
    statusElement.className = 'text-sm text-gray-200';
  }

  return needsTimer;
}

function updateGPSStatusDisplay() {
  const statusElement = document.getElementById('gps-status-indicator');
  if (!statusElement) return;

  const { status, accuracy } = appState.gps;

  let statusClasses = '';
  let statusText = '';
  let statusIcon = '';

  switch (status) {
    case 'getting':
      statusClasses = ' bg-blue-100 text-blue-700';
      statusText = 'Getting GPS...';
      statusIcon = 'loader-2';
      break;
    case 'ready':
      statusClasses = ' bg-green-100 text-green-700';
      statusText = `GPS Ready (±${accuracy.toFixed(0)}m)`;
      statusIcon = 'navigation';
      break;
    case 'poor':
      statusClasses = ' bg-amber-100 text-amber-700';
      statusText = `Poor GPS (±${accuracy.toFixed(0)}m)`;
      statusIcon = 'navigation';
      break;
    case 'error':
      statusClasses = ' bg-red-100 text-red-700';
      statusText = 'GPS Error';
      statusIcon = 'navigation-off';
      break;
    case 'inactive':
    default:
      statusElement.className = 'text-xs px-2 py-1 rounded-full flex items-center';
      statusElement.style.display = 'none';
      delete statusElement.dataset.shown;
      return;
  }

  // This runs on every GPS fix - several a second on some phones - and the
  // pill usually says exactly what it said last time. Leave it alone then,
  // rather than rebuilding it and its icon, which also restarts the spinner.
  const shown = `${status}|${statusText}`;
  if (statusElement.dataset.shown === shown) return;
  statusElement.dataset.shown = shown;

  statusElement.className = 'text-xs px-2 py-1 rounded-full flex items-center' + statusClasses;
  statusElement.style.display = 'flex';
  statusElement.innerHTML = `
    <i data-lucide="${statusIcon}" class="w-3 h-3 mr-1 ${status === 'getting' ? 'animate-spin' : ''}"></i>
    <span>${statusText}</span>
  `;

  // Re-initialize Lucide icons for the new icon
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function createGPSStatusIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'gps-status-indicator';
  indicator.className = 'text-xs px-2 py-1 rounded-full flex items-center';
  indicator.style.display = 'none';
  return indicator;
}

// =============================================================================
// PWA INSTALLATION AND CONNECTIVITY STATUS
// =============================================================================

// PWA installation prompt functionality
let deferredPrompt;

// Listen for the beforeinstallprompt event
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  // Show the install button
  showInstallButton();
});

// Function to show the install button
function showInstallButton() {
  // Only show if we have a deferred prompt and we're on the landing page
  if (!deferredPrompt || appState.page !== 'landing') return;

  const container = document.querySelector('.flex.flex-col.space-y-4');
  if (!container) return;

  // Check if we already added the button
  if (document.getElementById('pwa-install-btn')) return;

  // Create install button
  const installButton = UIBuilder.createButton('Install QR Conquest', function() {
    showInstallPrompt();
  }, 'bg-purple-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-purple-700 w-full', 'download');
  installButton.id = 'pwa-install-btn';

  // Insert at the beginning of the container
  container.prepend(installButton);
}

// Function to show the installation prompt
function showInstallPrompt() {
  if (!deferredPrompt) return;

  // Show the installation prompt
  deferredPrompt.prompt();

  // Wait for the user to respond to the prompt
  deferredPrompt.userChoice.then((choiceResult) => {
    if (choiceResult.outcome === 'accepted') {
      console.log('User accepted the install prompt');

      // Show success notification
      showNotification('QR Conquest has been installed! For the best experience, please restart the app.', 'success');
    } else {
      console.log('User dismissed the install prompt');
    }

    // Clear the deferred prompt variable
    deferredPrompt = null;

    // Remove the install button
    const installButton = document.getElementById('pwa-install-btn');
    if (installButton) installButton.remove();
  });
}

// Online/offline status handling
function setupOnlineStatusMonitoring() {
  // Handle online event
  window.addEventListener('online', function () {
    console.log('App is now online');
    showNotification('You are back online', 'success');
    updateOnlineStatus(true);
  });

  // Handle offline event
  window.addEventListener('offline', function () {
    console.log('App is now offline');
    showNotification('You are offline. Some features may be limited.', 'warning');
    updateOnlineStatus(false);
  });

  // Update status initially
  updateOnlineStatus(navigator.onLine);
}

// Update the UI based on online status
function updateOnlineStatus(isOnline) {
  // Find the status indicator or create it if it doesn't exist
  let statusIndicator = document.getElementById('online-status-indicator');

  if (!statusIndicator) {
    // Create the indicator if it doesn't exist
    statusIndicator = document.createElement('div');
    statusIndicator.id = 'online-status-indicator';
    statusIndicator.className = 'fixed bottom-2 right-2 z-50 px-3 py-1 rounded-full text-xs font-medium flex items-center';

    const statusDot = document.createElement('span');
    statusDot.id = 'status-dot';
    statusDot.className = 'w-2 h-2 rounded-full mr-1';
    statusIndicator.appendChild(statusDot);

    const statusText = document.createElement('span');
    statusText.id = 'status-text';
    statusIndicator.appendChild(statusText);

    document.body.appendChild(statusIndicator);
  }

  // Update the indicator
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  if (isOnline) {
    statusIndicator.className = 'fixed bottom-2 right-2 z-50 px-3 py-1 rounded-full text-xs font-medium flex items-center bg-green-100 text-green-800';
    statusDot.className = 'w-2 h-2 rounded-full mr-1 bg-green-500';
    statusText.textContent = 'Online';
  } else {
    statusIndicator.className = 'fixed bottom-2 right-2 z-50 px-3 py-1 rounded-full text-xs font-medium flex items-center bg-amber-100 text-amber-800';
    statusDot.className = 'w-2 h-2 rounded-full mr-1 bg-amber-500';
    statusText.textContent = 'Offline';
  }
}

// Generate QR codes with library loading
async function generateQRCode(elementId, url) {
  const qrDiv = document.getElementById(elementId);
  if (!qrDiv) {
    console.error('QR code container not found:', elementId);
    return;
  }

  try {
    // Load QR code library if not already loaded
    await loadQRCodeLibrary();

    // Clear any existing content
    qrDiv.innerHTML = '';

    // Generate QR code
    new QRCode(qrDiv, {
      text: url,
      width: 200,
      height: 200,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

  } catch (error) {
    console.error('Failed to generate QR code:', error);

    // Show fallback content
    qrDiv.innerHTML = '';
    const fallbackContainer = UIBuilder.createElement('div', {
      className: 'text-center text-gray-600 p-8'
    });

    const fallbackIcon = UIBuilder.createElement('i', {
      'data-lucide': 'alert-circle',
      className: 'mx-auto h-12 w-12 text-gray-400 mb-2'
    });
    fallbackContainer.appendChild(fallbackIcon);

    const fallbackText1 = UIBuilder.createElement('p', {
      textContent: 'QR Code generation failed'
    });
    fallbackContainer.appendChild(fallbackText1);

    const fallbackText2 = UIBuilder.createElement('p', {
      className: 'text-xs mt-1',
      textContent: 'Use the link above instead'
    });
    fallbackContainer.appendChild(fallbackText2);

    qrDiv.appendChild(fallbackContainer);
  }
}

let headerTimerInterval = null;

function startHeaderTimer() {
  // Clear any existing timer first
  if (headerTimerInterval) {
    clearInterval(headerTimerInterval);
  }

  headerTimerInterval = setInterval(() => {
    const statusElement = document.getElementById('game-status-text');

    // Use the same function for updates - it returns whether to continue
    const shouldContinue = updateGameStatusText(statusElement);

    // Self-cancel if no longer needed
    if (!shouldContinue) {
      clearInterval(headerTimerInterval);
      headerTimerInterval = null;
    }
  }, 1000);
}

// =============================================================================
// BASE VIEW PAGE (quiz capture) - base status with attack animations
// =============================================================================

// Current state of the base being viewed, preferring the live quiz session
// (updated on every answer) over the polled game data
function getBaseViewData() {
  const baseId = appState.baseViewBaseId;
  if (!baseId) return null;

  // While an attack is in flight the base is shown as it stood before the
  // hit, so the change is seen happening rather than being there already
  const pending = appState.baseViewPending;
  if (pending && pending.baseId === baseId) return pending;

  const session = appState.quizSession && appState.quizSession.baseId === baseId
    ? appState.quizSession
    : null;
  const base = (appState.gameData.bases || []).find(function (b) { return b.id === baseId; });

  if (!session && !base) return null;

  return {
    name: session ? session.baseName : base.name,
    ownerTeamId: session ? session.ownerTeamId : (base ? base.ownedBy : null),
    shield: session ? (session.shield || 0) : ((base && base.shield) || 0)
  };
}

// The moment an attack resolves on screen: drop the pre-attack snapshot so
// the base view shows the state the attack produced
function settleBaseView() {
  appState.baseViewPending = null;
  updateBaseViewInfo();
}

// Page shown once a base with a quiz has been scanned: the base, its current
// owner and its shield strength, with the quiz modal loaded on top
function renderBaseView() {
  const container = document.createElement('div');
  container.className = 'max-w-md mx-auto';

  const data = getBaseViewData();
  if (!data) {
    // Nothing to show (e.g. a reload wiped the state) - back to the game
    setTimeout(function () { navigateTo('gameView'); }, 0);
    return container;
  }

  const card = UIBuilder.createElement('div', {
    className: 'bg-white rounded-lg shadow-md p-6 mb-6 text-center'
  });

  // Scene: the base graphic plus room for the attack animation around it
  const scene = UIBuilder.createElement('div', {
    id: 'base-view-scene',
    className: 'relative mx-auto mb-4 flex items-center justify-center overflow-hidden',
    style: { height: '11rem' }
  });

  const graphic = UIBuilder.createElement('div', {
    id: 'base-view-graphic',
    className: 'w-28 h-28 rounded-full flex items-center justify-center shadow-lg transition-colors duration-500'
  });
  graphic.appendChild(UIBuilder.createElement('i', {
    'data-lucide': 'castle',
    className: 'w-14 h-14 text-white'
  }));
  scene.appendChild(graphic);
  card.appendChild(scene);

  card.appendChild(UIBuilder.createElement('h2', {
    id: 'base-view-name',
    className: 'text-2xl font-bold text-gray-900 mb-1',
    textContent: data.name
  }));

  card.appendChild(UIBuilder.createElement('p', {
    id: 'base-view-owner',
    className: 'text-gray-700 mb-2'
  }));

  // Shields only exist in quiz-capture games; elsewhere a base is simply
  // held or not, so the row would always read zero
  const quizEnabled = !!(appState.gameData.settings && appState.gameData.settings.quiz_enabled);
  if (quizEnabled) {
    const shieldRow = UIBuilder.createElement('div', {
      className: 'flex items-center justify-center gap-2 text-gray-800'
    });
    shieldRow.appendChild(UIBuilder.createElement('i', {
      'data-lucide': 'shield',
      className: 'w-5 h-5 text-purple-600'
    }));
    shieldRow.appendChild(UIBuilder.createElement('span', {
      id: 'base-view-shield',
      className: 'font-semibold'
    }));
    card.appendChild(shieldRow);
  }

  container.appendChild(card);

  const actions = UIBuilder.createElement('div', { className: 'flex gap-4' });
  actions.appendChild(UIBuilder.createButton('Scan Another Base', function () {
    navigateTo('scanQR');
  }, 'flex-1 bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 transition-colors', 'camera'));
  actions.appendChild(UIBuilder.createButton('Back to Map', function () {
    navigateTo('gameView');
  }, 'flex-1 bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors', 'map'));
  container.appendChild(actions);

  updateBaseViewInfo(container);

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    setTimeout(function () { window.lucide.createIcons(); }, 0);
  }

  return container;
}

// Refresh the owner line, shield count and graphic colour from current state.
// root is optional - during the initial render the elements aren't in the
// document yet, so the freshly built container is passed in instead.
function updateBaseViewInfo(root) {
  const scope = root || document;
  const data = getBaseViewData();
  if (!data) return;

  const graphic = scope.querySelector('#base-view-graphic');
  const ownerEl = scope.querySelector('#base-view-owner');
  const shieldEl = scope.querySelector('#base-view-shield');
  if (!graphic && !ownerEl && !shieldEl) return;

  let ownerText = 'Neutral - not held by any team';
  let color = getHexColorForTailwind('bg-gray-400');

  if (data.ownerTeamId) {
    const team = (appState.gameData.teams || []).find(function (t) { return t.id === data.ownerTeamId; });
    const isOwnTeam = data.ownerTeamId === getAuthState().teamId;
    const teamName = team ? team.name : 'Unknown Team';
    ownerText = isOwnTeam ? 'Held by your team (' + teamName + ')' : 'Held by ' + teamName;
    if (team) color = getHexColorForTailwind(team.color);
  }

  if (graphic) graphic.style.backgroundColor = color;
  if (ownerEl) ownerEl.textContent = ownerText;
  if (shieldEl) shieldEl.textContent = 'Shield strength: ' + data.shield;
}

// Play an attack animation on the base view scene. kind is 'hit', 'miss' or
// 'reinforce'; outcome is the server outcome for a correct answer ('reduced',
// 'neutralised', 'captured', 'reinforced', 'already_max'). Calls done() when
// the animation finishes, or immediately if the scene isn't on screen.
function playBaseAttackAnimation(kind, outcome, done) {
  const scene = document.getElementById('base-view-scene');
  const graphic = document.getElementById('base-view-graphic');
  const finish = typeof done === 'function' ? done : function () {};

  if (!scene || !graphic) {
    // Nothing to animate on, so don't leave the pre-attack snapshot pinned
    // over the real state
    settleBaseView();
    finish();
    return;
  }

  const LABELS = {
    reduced: '-1 Shield',
    neutralised: 'Neutralised!',
    captured: 'Captured!',
    reinforced: '+1 Shield',
    already_max: 'Shield full!',
    held: 'Still yours!'
  };

  function showLabel(text, colorClass) {
    const label = UIBuilder.createElement('div', {
      className: 'base-anim-label ' + colorClass,
      textContent: text
    });
    scene.appendChild(label);
    setTimeout(function () { label.remove(); }, 1100);
  }

  function pulse(className, duration) {
    graphic.classList.add(className);
    setTimeout(function () { graphic.classList.remove(className); }, duration);
  }

  if (kind === 'reinforce') {
    // The base is already the player's own: no attack, just a pulse
    pulse('base-reinforce-pulse', 900);
    showLabel(LABELS[outcome] || '+1 Shield', 'text-green-600');
    settleBaseView();
    setTimeout(finish, 1000);
    return;
  }

  // Throw a projectile from the bottom-left corner of the scene
  const proj = UIBuilder.createElement('div', {
    className: 'base-projectile',
    textContent: '⚔️'
  });
  proj.style.left = '8px';
  proj.style.top = (scene.clientHeight - 44) + 'px';
  scene.appendChild(proj);

  const flightMs = 550;
  let dx, dy;
  if (kind === 'hit') {
    // Into the middle of the scene, where the base graphic sits
    dx = scene.clientWidth / 2 - 24;
    dy = -(scene.clientHeight / 2 - 24);
  } else {
    // Sail right past the base and out of the scene
    dx = scene.clientWidth + 20;
    dy = -(scene.clientHeight - 60);
  }

  requestAnimationFrame(function () {
    proj.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + (kind === 'hit' ? 315 : 90) + 'deg)';
    if (kind === 'miss') proj.style.opacity = '0';
  });

  setTimeout(function () {
    proj.remove();

    if (kind === 'miss') {
      showLabel('Missed!', 'text-red-600');
      settleBaseView();
      setTimeout(finish, 800);
      return;
    }

    pulse(outcome === 'captured' ? 'base-captured' : 'base-hit', 850);
    showLabel(LABELS[outcome] || 'Hit!', outcome === 'captured' ? 'text-green-600' : 'text-red-600');
    settleBaseView();

    setTimeout(finish, 950);
  }, flightMs);
}

// Called by core.js after a capture in a game without quiz capture. Opens the
// base view showing the base as it stood, then attacks it: a hit that takes
// it, or - when the team already held it - a pulse that says so.
function showBaseCaptureAnimation(baseId, snapshot) {
  appState.baseViewBaseId = baseId;
  appState.baseViewPending = snapshot;
  navigateTo('baseView');

  const alreadyOurs = !!snapshot.ownerTeamId && snapshot.ownerTeamId === getAuthState().teamId;

  // Deferred to a macrotask so the animation starts on a settled page: the
  // scan handlers that got us here still have their own renders to unwind,
  // and any of those would tear the scene down mid-flight.
  setTimeout(function () {
    playBaseAttackAnimation(
      alreadyOurs ? 'reinforce' : 'hit',
      alreadyOurs ? 'held' : 'captured',
      settleBaseView
    );
  }, 0);
}

// =============================================================================
// QUIZ CAPTURE - PLAYER MODAL & COOLDOWN LOCKOUT (Section 14)
// =============================================================================

let quizModalRef = null;
let quizCountdownInterval = null;
let cooldownBannerInterval = null;

const QUIZ_OUTCOME_MESSAGES = {
  reduced: 'Correct! Shield reduced.',
  neutralised: 'Correct! Base neutralised!',
  captured: 'Correct! Base captured!',
  reinforced: 'Correct! Base reinforced.',
  already_max: 'Correct! This base is already fully reinforced.'
};

function formatCooldownRemaining(totalSeconds) {
  const seconds = Math.max(0, totalSeconds);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// Build the "Shield N — reduce it to capture" framing line for the base
// currently being attempted, from the live quiz session state
function quizFramingLine() {
  const session = appState.quizSession;
  if (!session) return '';

  if (session.ownerTeamId) {
    const isOwnTeam = session.ownerTeamId === getAuthState().teamId;
    if (isOwnTeam) {
      return `Your base, shield ${session.shield} — answer to reinforce`;
    }
    return `${getTeamName(session.ownerTeamId)}'s base, shield ${session.shield} — reduce it to capture`;
  }
  return 'Neutral — answer correctly to capture';
}

function renderQuizOptions(container) {
  container = container || document.getElementById('quiz-options-container');
  const questionTextEl = container && container.parentElement
    ? container.parentElement.querySelector('#quiz-question-text')
    : document.getElementById('quiz-question-text');
  const session = appState.quizSession;
  if (!container) return;

  container.innerHTML = '';

  if (!session || !session.question) {
    if (questionTextEl) questionTextEl.textContent = '';
    const msg = UIBuilder.createElement('p', {
      className: 'text-gray-600 italic text-center py-4',
      textContent: 'No more questions available right now - scan again shortly to keep going.'
    });
    container.appendChild(msg);
    return;
  }

  if (questionTextEl) questionTextEl.textContent = session.question.text;

  session.question.options.forEach(function (option) {
    const btn = UIBuilder.createButton(option.text, function () {
      Array.from(container.querySelectorAll('button')).forEach(function (b) {
        b.disabled = true;
        b.classList.add('opacity-50', 'cursor-not-allowed');
      });
      submitQuizAnswer(option.id);
    }, 'w-full bg-purple-50 hover:bg-purple-100 text-purple-900 py-3 px-4 rounded-lg text-left font-medium transition-colors border border-purple-200');
    container.appendChild(btn);
  });
}

function buildQuizModalContent() {
  const container = UIBuilder.createElement('div');

  const framing = UIBuilder.createElement('p', {
    className: 'text-sm font-medium text-gray-600 mb-4',
    id: 'quiz-framing-line',
    textContent: quizFramingLine()
  });
  container.appendChild(framing);

  const questionText = UIBuilder.createElement('h4', {
    className: 'text-lg font-semibold mb-4 text-gray-900',
    id: 'quiz-question-text'
  });
  container.appendChild(questionText);

  const optionsContainer = UIBuilder.createElement('div', {
    className: 'space-y-3',
    id: 'quiz-options-container'
  });
  container.appendChild(optionsContainer);

  renderQuizOptions(optionsContainer);

  return container;
}

// Called by core.js once a scan session has started successfully
function showQuizModal() {
  const session = appState.quizSession;
  if (!session) return;

  if (quizModalRef) {
    quizModalRef.close();
  }

  quizModalRef = UIBuilder.createModal({
    title: session.baseName,
    content: buildQuizModalContent(),
    size: 'md',
    actions: [{
      text: 'Close',
      onClick: function () {
        clearQuizSession();
        quizModalRef.close();
        if (appState.page === 'scanQR') {
          navigateTo('gameView');
        }
      },
      className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
    }],
    onClose: function () {
      quizModalRef = null;
    }
  });

  document.body.appendChild(quizModalRef);
  if (window.lucide) window.lucide.createIcons();
}

// Called by core.js after each correct answer. Hides the quiz modal, plays
// the attack animation on the base view behind it (hit, capture or
// reinforce), then refreshes the modal with the next question.
function showQuizOutcome(outcome, data) {
  if (!quizModalRef) return;

  showNotification(QUIZ_OUTCOME_MESSAGES[outcome] || 'Correct!', 'success');

  const refreshModal = function () {
    const framing = document.getElementById('quiz-framing-line');
    if (framing) framing.textContent = quizFramingLine();
    renderQuizOptions();
  };

  const scene = document.getElementById('base-view-scene');
  if (scene) {
    const modal = quizModalRef;
    // Faded out rather than hidden: the backdrop stays in the layout and keeps
    // swallowing taps, so the base view's own buttons can't be hit while the
    // animation plays. Hiding it outright let a tap on "Scan Another Base"
    // through, and the modal then came back on top of a live scanner.
    modal.style.opacity = '0';
    const kind = (outcome === 'reinforced' || outcome === 'already_max') ? 'reinforce' : 'hit';
    playBaseAttackAnimation(kind, outcome, function () {
      updateBaseViewInfo();
      // The player may have dismissed the modal (Escape) mid-animation
      if (quizModalRef === modal) {
        modal.style.opacity = '';
        refreshModal();
      }
    });
    return;
  }

  // No base view on screen to animate on, so nothing will settle the
  // pre-answer snapshot - drop it here instead
  settleBaseView();
  refreshModal();
}

function closeQuizModal() {
  if (quizModalRef) {
    quizModalRef.close();
  }
}

// Called by core.js when an answer comes back after the main game has rolled
// into the bonus round - replaces the quiz with the collect prompt, since
// the player is already standing at the base
function showBonusCollectPrompt(baseId, baseName, wasCorrect, qrCode) {
  closeQuizModal();

  const content = UIBuilder.createElement('div', { className: 'text-center' });

  content.appendChild(UIBuilder.createElement('i', {
    'data-lucide': 'flag',
    className: 'w-10 h-10 mx-auto mb-3 text-yellow-500'
  }));

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-lg font-semibold text-gray-900 mb-2',
    textContent: wasCorrect ? 'Correct - but the bonus round has started!' : 'The bonus round has started!'
  }));

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-sm text-gray-700',
    textContent: `The main game has ended, so bases can no longer be captured. ` +
      `Collect ${baseName} instead and bring its QR code back to the host for bonus points.`
  }));

  const modal = UIBuilder.createModal({
    title: 'Bonus Round',
    content: content,
    size: 'md',
    actions: [
      {
        text: 'Collect This Base',
        onClick: function () {
          modal.close();
          collectBase(baseId, qrCode);
        },
        className: 'flex-1 bg-yellow-500 text-white py-2 px-4 rounded-lg hover:bg-yellow-600 transition-colors',
        icon: 'flag'
      },
      {
        text: 'Not Now',
        onClick: function () {
          modal.close();
        },
        className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
      }
    ]
  });

  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
}

// Called by core.js after a wrong answer - replaces the quiz modal with the
// game-wide lockout state and a live countdown (Section 14). With
// options.animateMiss the attack-missed animation plays on the base view
// before the lockout modal appears.
function showCooldownLockout(cooldownUntil, explanation, options) {
  if (quizCountdownInterval) {
    clearInterval(quizCountdownInterval);
    quizCountdownInterval = null;
  }

  const content = UIBuilder.createElement('div', { className: 'text-center' });

  const icon = UIBuilder.createElement('i', {
    'data-lucide': 'lock',
    className: 'w-10 h-10 mx-auto mb-3 text-red-500'
  });
  content.appendChild(icon);

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-lg font-semibold text-red-600 mb-2',
    textContent: 'Wrong answer!'
  }));

  if (explanation) {
    content.appendChild(UIBuilder.createElement('p', {
      className: 'text-sm text-gray-700 mb-4 italic',
      textContent: explanation
    }));
  }

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-gray-600 mb-1',
    textContent: "You're locked out of capturing any base until:"
  }));

  const countdownEl = UIBuilder.createElement('div', {
    className: 'text-3xl font-bold text-gray-900 mb-2',
    id: 'quiz-cooldown-countdown'
  });
  content.appendChild(countdownEl);

  function tick() {
    const remaining = cooldownUntil - Math.floor(Date.now() / 1000);
    if (remaining <= 0) {
      countdownEl.textContent = 'Cooldown over - scan a base to try again';
      clearInterval(quizCountdownInterval);
      quizCountdownInterval = null;
      return;
    }
    countdownEl.textContent = formatCooldownRemaining(remaining);
  }
  tick();
  quizCountdownInterval = setInterval(tick, 1000);

  if (quizModalRef) {
    quizModalRef.close();
  }

  const openLockoutModal = function () {
    quizModalRef = UIBuilder.createModal({
      title: 'Locked Out',
      content: content,
      size: 'sm',
      actions: [{
        text: 'Close',
        onClick: () => {
          clearQuizSession();
          quizModalRef.close();
          if (appState.page === 'scanQR') {
            navigateTo('gameView');
          }
        },
        className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
      }],
      onClose: function () {
        quizModalRef = null;
      }
    });

    document.body.appendChild(quizModalRef);
    if (window.lucide) window.lucide.createIcons();
    updateCooldownBannerUI();
  };

  if (options && options.animateMiss && document.getElementById('base-view-scene')) {
    playBaseAttackAnimation('miss', null, openLockoutModal);
  } else {
    openLockoutModal();
  }
}

// Persistent bottom banner so a cooldown is visible even if the player
// dismissed the lockout modal or reloaded the page mid-cooldown
function updateCooldownBannerUI() {
  const cooldownUntil = getPlayerCooldownUntil();
  let banner = document.getElementById('cooldown-banner');

  if (!cooldownUntil) {
    if (banner) banner.remove();
    return;
  }

  if (!banner) {
    banner = UIBuilder.createElement('div', {
      id: 'cooldown-banner',
      className: 'fixed top-0 inset-x-0 z-[900] bg-red-600 text-white text-center py-2 text-sm font-medium shadow-md'
    });
    document.body.appendChild(banner);
  }

  const remaining = cooldownUntil - Math.floor(Date.now() / 1000);
  banner.textContent = remaining > 0
    ? `Locked out - ${formatCooldownRemaining(remaining)} remaining before you can capture again`
    : 'Cooldown over - scan a base to try again';
}

function startCooldownBannerMonitoring() {
  updateCooldownBannerUI();
  if (cooldownBannerInterval) clearInterval(cooldownBannerInterval);
  cooldownBannerInterval = setInterval(updateCooldownBannerUI, 1000);
}


// =============================================================================
// ANNOUNCEMENTS PANEL
// =============================================================================

// The open panel, or null. Held so an arriving announcement can refresh the
// list in place rather than reopening it under the reader.
let announcementModalRef = null;

function announcementPanelIsOpen() {
  return !!announcementModalRef;
}

// Header button with an unread count, shown to the host of the loaded game
// and to anyone playing in it
function createAnnouncementButton() {
  const button = UIBuilder.createElement('button', {
    className: 'relative mr-2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white py-2 px-3 rounded-lg transition-all duration-200',
    title: 'Messages',
    'aria-label': 'Messages',
    onClick: showAnnouncementPanel
  });

  button.appendChild(UIBuilder.createElement('i', { 'data-lucide': 'megaphone' }));

  button.appendChild(UIBuilder.createElement('span', {
    id: 'announcement-unread-badge',
    className: 'absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full px-1.5 hidden'
  }));

  setTimeout(function () {
    updateAnnouncementBadge();
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }, 0);

  return button;
}

// =============================================================================
// CONTACTING THE HOST
// =============================================================================

// The number the host published for this game, for the players in it. Empty
// for a host - they do not need to ring themselves - and for anyone who has
// not joined, who is never sent it.
function getHostPhone() {
  if (getAnnouncementRole() !== 'player') return '';
  const phone = appState.announcements && appState.announcements.hostPhone;
  return typeof phone === 'string' && phone.trim() ? phone.trim() : '';
}

// A tel: link needs the number without the way it is written - a dialler will
// take the spaces and brackets, but not every phone is a dialler
function buildHostPhoneHref(phone) {
  return 'tel:' + phone.replace(/[^0-9+]/g, '');
}

// =============================================================================
// APP MENU
// =============================================================================

// The header used to carry a "Host Menu" button and the footer a "Site
// Administration" link - two routes into the same kind of thing, at opposite
// ends of the page, and neither of use to the players who are most of the
// people here. Both now live behind one button, which also gives the legal
// links a home that is reachable without scrolling to the bottom of a map.
//
// Built as a modal rather than a dropdown: the app has no popover primitive,
// and full-width rows are a better tap target on the phone this is played on.

let appMenuModalRef = null;

// The "kebab" that opens the menu, sat beside the announcements button
function createAppMenuButton() {
  const button = UIBuilder.createElement('button', {
    className: 'bg-white bg-opacity-20 hover:bg-opacity-30 text-white py-2 px-3 rounded-lg transition-all duration-200',
    title: 'Menu',
    'aria-label': 'Menu',
    onClick: showAppMenu
  });

  button.appendChild(UIBuilder.createElement('i', { 'data-lucide': 'more-vertical' }));

  setTimeout(function () {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }, 0);

  return button;
}

// One row of the menu. The description carries what the label cannot say in
// two words - who a route is for, so a player can see it is not for them
function createAppMenuRow(icon, label, description, onClick) {
  const row = UIBuilder.createElement('button', {
    className: 'w-full flex items-start gap-3 text-left px-3 py-3 rounded-lg hover:bg-gray-100 transition-colors',
    onClick: function () {
      closeAppMenu();
      onClick();
    }
  });

  row.appendChild(UIBuilder.createElement('i', {
    'data-lucide': icon,
    className: 'text-gray-500 mt-0.5 flex-shrink-0'
  }));

  const text = UIBuilder.createElement('div');
  text.appendChild(UIBuilder.createElement('div', {
    className: 'font-medium text-gray-900',
    textContent: label
  }));
  text.appendChild(UIBuilder.createElement('div', {
    className: 'text-xs text-gray-500',
    textContent: description
  }));
  row.appendChild(text);

  return row;
}

function closeAppMenu() {
  if (appMenuModalRef) {
    appMenuModalRef.close();
  }
}

function showAppMenu() {
  closeAppMenu();

  const content = UIBuilder.createElement('div', { className: 'space-y-1' });

  // First, because it is the one thing in here a player might need in a hurry
  const hostPhone = getHostPhone();
  if (hostPhone) {
    content.appendChild(createAppMenuRow(
      'phone',
      'Call the host',
      hostPhone,
      function () {
        window.location.href = buildHostPhoneHref(hostPhone);
      }
    ));
  }

  content.appendChild(createAppMenuRow(
    'shield',
    'Host menu',
    'Set up and run a game. Hosts only',
    handleHostButtonClick
  ));

  content.appendChild(createAppMenuRow(
    'settings',
    'Site administration',
    'Manage hosts and games across this site',
    function () {
      navigateTo('siteAdminLogin');
    }
  ));

  // The two the footer also carries. Repeated here because the footer is below
  // the fold on a page showing a map, and reporting something should not
  // depend on finding your way to the bottom of it
  const legal = UIBuilder.createElement('div', {
    className: 'mt-2 pt-2 border-t border-gray-200 space-y-1'
  });

  legal.appendChild(createAppMenuRow(
    'lock',
    'Privacy',
    'What the game does with where you are',
    showPrivacyNoticeModal
  ));

  if (getAbuseContact()) {
    legal.appendChild(createAppMenuRow(
      'flag',
      'Report abuse',
      'Report content, or complain about a game',
      showAbuseReportModal
    ));
  }

  content.appendChild(legal);

  appMenuModalRef = UIBuilder.createModal({
    title: 'Menu',
    content: content,
    size: 'sm',
    actions: [{
      text: 'Close',
      onClick: closeAppMenu,
      className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
    }],
    onClose: function () {
      appMenuModalRef = null;
    }
  });

  // A menu is dismissed by tapping away from it, which createModal does not do
  // for its own dialogs - those ask a question and want an answer
  appMenuModalRef.addEventListener('click', function (e) {
    if (e.target === appMenuModalRef) closeAppMenu();
  });

  document.body.appendChild(appMenuModalRef);
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function updateAnnouncementBadge() {
  const badge = document.getElementById('announcement-unread-badge');
  if (!badge) return;

  const unread = (appState.announcements && appState.announcements.unread) || 0;
  badge.textContent = unread > 9 ? '9+' : String(unread);
  badge.classList.toggle('hidden', unread === 0);
}

function formatAnnouncementTime(sentAt) {
  if (!sentAt) return '';
  return new Date(sentAt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderAnnouncementList() {
  const list = document.getElementById('announcement-list');
  if (!list) return;

  const isHost = getAnnouncementRole() === 'host';
  const announcements = (appState.announcements && appState.announcements.items) || [];

  // Rebuilding scrolls to the newest, unless the reader has scrolled back
  // through the history and would be yanked away from it
  const nearBottom = (list.scrollHeight - list.scrollTop - list.clientHeight) < 40;

  list.innerHTML = '';

  if (!announcements.length) {
    const state = appState.announcements || {};
    let placeholder;

    if (!state.loaded && state.loading) {
      placeholder = 'Loading messages...';
    } else if (state.error) {
      placeholder = state.error;
    } else {
      placeholder = isHost
        ? 'Nothing sent yet. Anything you send here goes to every player in the game.'
        : 'Nothing from the host yet.';
    }

    list.appendChild(UIBuilder.createElement('p', {
      className: 'text-sm text-gray-500 text-center py-6',
      textContent: placeholder
    }));
    return;
  }

  announcements.forEach(function (announcement) {
    const card = UIBuilder.createElement('div', {
      className: 'bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm'
    });

    const header = UIBuilder.createElement('div', {
      className: 'flex items-start justify-between gap-2 mb-1'
    });

    header.appendChild(UIBuilder.createElement('div', {
      className: 'text-xs text-gray-500',
      textContent: (isHost ? 'Sent to everyone at ' : 'From the host at ') +
        formatAnnouncementTime(announcement.sentAt)
    }));

    // Only the host can take a message back down, and only their own game's
    if (isHost) {
      const deleteButton = UIBuilder.createElement('button', {
        className: 'text-gray-400 hover:text-red-900 transition-colors flex-shrink-0',
        title: 'Delete this message',
        'aria-label': 'Delete this message',
        onClick: function () {
          deleteAnnouncementFromPanel(announcement, deleteButton);
        }
      });
      deleteButton.appendChild(UIBuilder.createElement('i', {
        'data-lucide': 'trash-2',
        className: 'w-4 h-4'
      }));
      header.appendChild(deleteButton);
    }

    card.appendChild(header);

    card.appendChild(UIBuilder.createElement('p', {
      className: 'text-sm text-gray-800 whitespace-pre-wrap break-words',
      textContent: announcement.body
    }));

    list.appendChild(card);
  });

  // The cards were just rebuilt, so any icon in them is still a placeholder
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  if (nearBottom) {
    list.scrollTop = list.scrollHeight;
  }
}

// Withdraw one message. It goes for the players too, so ask first - and say
// what deleting does and does not undo, because a player who already read it
// has read it.
async function deleteAnnouncementFromPanel(announcement, deleteButton) {
  const confirmed = confirm(
    'Delete this message?\n\nIt disappears from every player\'s list and from ' +
    'yours. Anyone who has already read it has still read it.'
  );
  if (!confirmed) return;

  deleteButton.disabled = true;
  deleteButton.classList.add('opacity-50');

  const deleted = await deleteAnnouncement(announcement.id);

  if (deleted) {
    showNotification('Message deleted', 'success');
  } else if (deleteButton.isConnected) {
    deleteButton.disabled = false;
    deleteButton.classList.remove('opacity-50');
  }
}

function buildAnnouncementComposer() {
  const composer = UIBuilder.createElement('div', { className: 'mt-4 space-y-2' });

  composer.appendChild(UIBuilder.createElement('textarea', {
    id: 'announcement-body',
    className: 'w-full p-2 border border-gray-300 rounded-lg',
    rows: '2',
    maxlength: String(ANNOUNCEMENT_MAX_LENGTH),
    placeholder: 'Message every player...'
  }));

  const sendButton = UIBuilder.createButton('Send to everyone', function () {
    sendAnnouncementFromPanel(sendButton);
  }, 'w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors', 'send');
  composer.appendChild(sendButton);

  return composer;
}

async function sendAnnouncementFromPanel(sendButton) {
  const textarea = document.getElementById('announcement-body');
  if (!textarea) return;

  const body = textarea.value.trim();
  if (!body) {
    showNotification('Type a message before sending.', 'warning');
    return;
  }

  sendButton.disabled = true;
  sendButton.classList.add('opacity-60');

  const sent = await sendAnnouncement(body);

  sendButton.disabled = false;
  sendButton.classList.remove('opacity-60');

  if (sent) {
    textarea.value = '';
    // Always follow your own message down, wherever the list was scrolled
    const list = document.getElementById('announcement-list');
    if (list) list.scrollTop = list.scrollHeight;
  }
}

function showAnnouncementPanel() {
  const role = getAnnouncementRole();
  if (!role) return;

  if (announcementModalRef) {
    announcementModalRef.close();
  }

  const isHost = role === 'host';
  const content = UIBuilder.createElement('div');

  const hostPhone = getHostPhone();

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-sm text-gray-600 mb-3',
    textContent: isHost
      ? 'Goes to every player in this game. There is no reply channel - players contact you the way you told them to. Delete a message to take it off everyone\'s list.'
      : hostPhone
        ? 'Messages from your game host. You cannot reply here - call them instead.'
        : 'Messages from your game host. You cannot reply here - contact your host the way they told you to.'
  }));

  // The panel has always told players to contact the host "the way they told
  // you to" without giving them a way. When the host has published a number,
  // this is it, above the messages rather than below them - someone opening
  // this with a problem is not here to read
  if (hostPhone) {
    const callLink = UIBuilder.createElement('a', {
      className: 'flex items-center gap-3 mb-3 px-3 py-2 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors',
      href: buildHostPhoneHref(hostPhone)
    });

    callLink.appendChild(UIBuilder.createElement('i', {
      'data-lucide': 'phone',
      className: 'text-purple-700 flex-shrink-0'
    }));

    const callText = UIBuilder.createElement('div');
    callText.appendChild(UIBuilder.createElement('div', {
      className: 'font-medium text-purple-900',
      textContent: 'Call the host'
    }));
    callText.appendChild(UIBuilder.createElement('div', {
      className: 'text-xs text-purple-700',
      textContent: hostPhone
    }));
    callLink.appendChild(callText);

    content.appendChild(callLink);
  }

  content.appendChild(UIBuilder.createElement('div', {
    id: 'announcement-list',
    className: 'bg-gray-50 rounded-lg p-3 space-y-2 max-h-56 sm:max-h-72 overflow-y-auto'
  }));

  if (isHost) {
    content.appendChild(buildAnnouncementComposer());
  } else if (getAbuseContact()) {
    // Players encounter the host's words here, so the reporting route sits
    // next to them rather than only in the footer
    const reportRow = UIBuilder.createElement('div', { className: 'mt-3 text-right' });
    reportRow.appendChild(createAbuseReportLink('text-xs text-gray-500 hover:text-gray-700 underline'));
    content.appendChild(reportRow);
  }

  announcementModalRef = UIBuilder.createModal({
    title: isHost ? 'Message all players' : 'Messages from the host',
    content: content,
    size: 'lg',
    actions: [{
      text: 'Close',
      onClick: function () {
        announcementModalRef.close();
      },
      className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
    }],
    onClose: function () {
      announcementModalRef = null;
    }
  });

  document.body.appendChild(announcementModalRef);
  if (window.lucide) window.lucide.createIcons();

  renderAnnouncementList();
  const list = document.getElementById('announcement-list');
  if (list) list.scrollTop = list.scrollHeight;

  markAnnouncementsRead();

  // Make sure the reader is looking at the latest, not the last poll
  fetchAnnouncements();
}

// Called by core.js whenever the announcements change
function refreshAnnouncementPanel() {
  if (!announcementModalRef) return;

  renderAnnouncementList();

  // Anything that arrives while the panel is open has been seen
  markAnnouncementsRead();
}



// =============================================================================
// ABUSE REPORTING
// =============================================================================

// The site administrator's contact address, injected into the page shell by
// the server (see render_index in flask_app.py). Empty means this deployment
// has not published a reporting route, and nothing about reporting is shown.
function getAbuseContact() {
  const contact = window.QRC_ABUSE_CONTACT;
  return typeof contact === 'string' && contact.trim() ? contact.trim() : null;
}

// Pre-fill what the administrator will need to find the content again: the
// game it was in, and when the report was made. Reports arrive by email, so
// there is nothing to look up on this end afterwards.
function buildAbuseReportMailto(contact) {
  const game = appState.gameData || {};
  const bodyLines = [
    'What happened:',
    '',
    '',
    'Where you saw it (a message from the host, a game, team or base name, something else):',
    '',
    '',
    '---',
    'Game: ' + (game.name || 'not in a game'),
    'Game ID: ' + (game.id || 'n/a'),
    'Reported: ' + new Date().toLocaleString()
  ];

  return 'mailto:' + contact +
    '?subject=' + encodeURIComponent('QR Conquest - report') +
    '&body=' + encodeURIComponent(bodyLines.join('\n'));
}

function showAbuseReportModal() {
  const contact = getAbuseContact();
  if (!contact) return;

  const content = UIBuilder.createElement('div', { className: 'space-y-3 text-sm text-gray-700' });

  content.appendChild(UIBuilder.createElement('p', {
    textContent: 'Use this to report something a host has written - a message they sent, or a game, team or base name - or to complain about how a game is being run.'
  }));

  content.appendChild(UIBuilder.createElement('p', {
    textContent: 'It goes to the administrator who runs this site, not to your game host. If you need your host, contact them the way they told you to.'
  }));

  const addressBox = UIBuilder.createElement('div', {
    className: 'bg-gray-50 border border-gray-200 rounded-lg p-3 break-all font-medium text-gray-900',
    textContent: contact
  });
  content.appendChild(addressBox);

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-gray-600',
    textContent: 'Say what you saw, where you saw it, and roughly when. If you or someone else is in immediate danger, contact the emergency services first.'
  }));

  const modal = UIBuilder.createModal({
    title: 'Report content or a problem',
    content: content,
    actions: [
      {
        text: 'Open email app',
        onClick: function () {
          window.location.href = buildAbuseReportMailto(contact);
        },
        className: 'flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors',
        icon: 'mail'
      },
      {
        text: 'Close',
        onClick: function () {
          modal.close();
        },
        className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
      }
    ]
  });

  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
}

// A plain text link, used in the footer and under the announcement list
function createAbuseReportLink(className) {
  const link = UIBuilder.createElement('a', {
    className: className,
    textContent: 'Report abuse',
    href: '#'
  });
  link.addEventListener('click', function (e) {
    e.preventDefault();
    showAbuseReportModal();
  });
  return link;
}

// =============================================================================
// PRIVACY NOTICE
// =============================================================================
//
// Players are children as often as not, so the notice is written to be read
// by one: short sentences, ordinary words, no legal vocabulary. It is shown
// twice over, and both are before anything can ask the browser for a
// position:
//
//   - in full on the join page, which is where a player decides whether to
//     play at all, and
//   - as a modal the first time this device is about to be asked for its
//     location, which catches the player who reaches the scanner before the
//     join page and the host who never sees one.
//
// The footer link opens the same words again at any time.

// Bump this when the wording changes in a way a player should read again -
// a device that accepted an older version is asked once more.
const PRIVACY_NOTICE_VERSION = '1';
const PRIVACY_NOTICE_STORAGE_KEY = 'privacyNoticeAccepted';

// localStorage throws in some private-browsing modes. Falling back to a
// per-load flag means such a device is asked once per visit rather than on
// every page that wants a position.
let privacyNoticeAcceptedThisLoad = false;

// The modal is a singleton: two pages wanting a position at once should not
// stack two copies of the same notice on top of each other.
let privacyNoticeModalRef = null;
let privacyNoticePendingCallbacks = [];

// How long a finished game is kept before it is deleted. The server rewrites
// the value in the page shell to whatever GAME_RETENTION_DAYS says, so the
// notice quotes this deployment's real retention rule rather than a default
// that may not be true here.
function getRetentionDays() {
  const days = Number(window.QRC_RETENTION_DAYS);
  return Number.isFinite(days) && days >= 1 ? Math.floor(days) : 30;
}

function hasAcceptedPrivacyNotice() {
  if (privacyNoticeAcceptedThisLoad) return true;
  try {
    return localStorage.getItem(PRIVACY_NOTICE_STORAGE_KEY) === PRIVACY_NOTICE_VERSION;
  } catch (e) {
    return false;
  }
}

function recordPrivacyNoticeAccepted() {
  privacyNoticeAcceptedThisLoad = true;
  try {
    localStorage.setItem(PRIVACY_NOTICE_STORAGE_KEY, PRIVACY_NOTICE_VERSION);
  } catch (e) {
    console.warn('Could not remember that the privacy notice was read:', e);
  }
}

// One point of the notice: a picture to anchor it, a heading to skim, and a
// couple of short sentences underneath
function createPrivacyPoint(symbol, heading, body) {
  const row = UIBuilder.createElement('div', { className: 'flex gap-3' });

  row.appendChild(UIBuilder.createElement('div', {
    className: 'text-2xl leading-none flex-shrink-0',
    'aria-hidden': 'true',
    textContent: symbol
  }));

  const text = UIBuilder.createElement('div');
  text.appendChild(UIBuilder.createElement('p', {
    className: 'font-bold text-gray-900',
    textContent: heading
  }));
  text.appendChild(UIBuilder.createElement('p', {
    className: 'text-gray-700',
    textContent: body
  }));
  row.appendChild(text);

  return row;
}

// The notice itself. Same words wherever it appears - on the join page, in
// the modal before the location prompt, and from the footer link.
function buildPrivacyNoticeContent(options) {
  const forHost = !!(options && options.forHost);
  const days = getRetentionDays();
  const dayCount = days === 1 ? '1 day' : days + ' days';

  const content = UIBuilder.createElement('div', { className: 'space-y-4 text-sm' });

  if (forHost) {
    content.appendChild(UIBuilder.createElement('p', {
      className: 'text-gray-700',
      textContent: 'This is what the app does with location while you run a game.'
    }));

    content.appendChild(createPrivacyPoint(
      '📍',
      'Where you are',
      'Your phone shows your own position on your map, and puts a new base where you are standing when you add one. Your position is not sent to the server, and players never see where you are.'
    ));

    content.appendChild(createPrivacyPoint(
      '👀',
      'Where your players are',
      'While the game is running you can see your players on your map. Every player is told this before they join. Those positions are deleted the moment the game ends.'
    ));

    content.appendChild(createPrivacyPoint(
      '🗺️',
      'The map',
      'The map pictures come from OpenStreetMap, a free map made by people all around the world. Your phone asks their computers for the pictures, so they can see that a phone near you wanted a map. They are not told who you are or anything about the game.'
    ));

    content.appendChild(createPrivacyPoint(
      '🗑️',
      'How long it is kept',
      'Positions are deleted as soon as the game ends. The rest of the game - the scores, the names, anything you wrote - is deleted ' + dayCount + ' after that.'
    ));

    return content;
  }

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-gray-700',
    textContent: 'This game uses your phone to know where you are. Here is what that means. It is short, so please read it.'
  }));

  content.appendChild(createPrivacyPoint(
    '📍',
    'Where you are',
    'While you are playing, your phone tells the game where you are. That is how the game knows you are standing at a base. The person running the game can see you on their map. Other players cannot see you - they only see the scores.'
  ));

  content.appendChild(createPrivacyPoint(
    '🦡',
    'Your game name',
    'The game makes up a name for you, like quiet-badger. You never type your real name, so the game never learns it.'
  ));

  content.appendChild(createPrivacyPoint(
    '🗺️',
    'The map',
    'The map pictures come from OpenStreetMap, a free map made by people all around the world. Your phone asks their computers for the pictures, so they can see that a phone near you wanted a map. They are not told your name, your team, or anything about the game.'
  ));

  content.appendChild(createPrivacyPoint(
    '🗑️',
    'It is not kept for ever',
    'When the game finishes, where you were is deleted straight away. The rest of the game, like the scores, is deleted ' + dayCount + ' later.'
  ));

  content.appendChild(createPrivacyPoint(
    '🛑',
    'You can say no',
    'Your phone will ask if this game can use your location. You can say no, and you can stop playing whenever you want. Without it the game cannot check that you are at a base.'
  ));

  content.appendChild(UIBuilder.createElement('p', {
    className: 'text-gray-700 font-medium',
    textContent: 'Not sure about any of this? Ask the person running the game, or a grown-up you trust, before you join.'
  }));

  return content;
}

// Shows the notice. With needsAcceptance the player has to say they have read
// it before whatever wanted their location may carry on; without it the
// notice is simply there to read again.
function showPrivacyNoticeModal(options) {
  const opts = options || {};
  const needsAcceptance = !!opts.needsAcceptance;
  // A host who has also joined a team is a player like any other - their
  // position does reach the server - so only a host without one gets the
  // host wording
  const authState = getAuthState();
  const forHost = opts.forHost !== undefined
    ? opts.forHost
    : (authState.isHost && !authState.hasTeam);

  // Already open: fold this caller's callback into the notice on screen
  // rather than stacking a second copy of it
  if (privacyNoticeModalRef) {
    if (needsAcceptance && opts.onAccepted) {
      privacyNoticePendingCallbacks.push(opts.onAccepted);
    }
    return privacyNoticeModalRef;
  }

  if (needsAcceptance && opts.onAccepted) {
    privacyNoticePendingCallbacks.push(opts.onAccepted);
  }

  let accepted = false;

  const actions = needsAcceptance
    ? [
        {
          text: 'OK, got it',
          onClick: function () {
            accepted = true;
            recordPrivacyNoticeAccepted();
            modal.close();
            const callbacks = privacyNoticePendingCallbacks;
            privacyNoticePendingCallbacks = [];
            callbacks.forEach(function (callback) {
              try {
                callback();
              } catch (e) {
                console.error('Privacy notice callback failed:', e);
              }
            });
          },
          className: 'flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors'
        },
        {
          text: 'Not now',
          onClick: function () {
            modal.close();
          },
          className: 'flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors'
        }
      ]
    : [
        {
          text: 'Close',
          onClick: function () {
            modal.close();
          },
          className: 'flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors'
        }
      ];

  // The notice scrolls inside the modal rather than pushing the buttons off
  // the bottom of a phone screen - "OK, got it" has to be visible from the
  // start, not something to be discovered by scrolling
  const scrollArea = UIBuilder.createElement('div');

  const scrollBox = UIBuilder.createElement('div', {
    className: 'max-h-[55vh] overflow-y-auto pr-1'
  });
  scrollBox.appendChild(buildPrivacyNoticeContent({ forHost: forHost }));
  scrollArea.appendChild(scrollBox);

  // Shown only on a screen too short for the whole notice, so nobody taps OK
  // over words they had no idea were there
  const scrollHint = UIBuilder.createElement('p', {
    className: 'text-xs text-gray-500 text-center mt-2',
    textContent: 'There is more underneath - keep scrolling.'
  });
  scrollHint.style.display = 'none';
  scrollArea.appendChild(scrollHint);

  const updateScrollHint = function () {
    const more = scrollBox.scrollHeight - scrollBox.clientHeight - scrollBox.scrollTop;
    scrollHint.style.display = more > 8 ? 'block' : 'none';
  };
  scrollBox.addEventListener('scroll', updateScrollHint);

  const modal = UIBuilder.createModal({
    title: forHost ? 'Location and privacy' : 'Before you play',
    content: scrollArea,
    size: 'lg',
    actions: actions,
    onClose: function () {
      privacyNoticeModalRef = null;
      if (needsAcceptance && !accepted) {
        // Escape key or "Not now" - nothing asks for a position, and the
        // callbacks waiting on it are dropped
        privacyNoticePendingCallbacks = [];
        if (window.showNotification) {
          window.showNotification(
            'No problem - you can read this again from the Privacy link at the bottom of the screen.',
            'info'
          );
        }
      }
    }
  });

  privacyNoticeModalRef = modal;
  document.body.appendChild(modal);
  updateScrollHint();

  return modal;
}

// Promise form, for the capture path: resolves true once the notice has been
// read, false if the player closed it instead
function ensurePrivacyNoticeAccepted(options) {
  if (hasAcceptedPrivacyNotice()) {
    return Promise.resolve(true);
  }

  return new Promise(function (resolve) {
    const opts = Object.assign({}, options || {}, {
      needsAcceptance: true,
      onAccepted: function () { resolve(true); }
    });
    const modal = showPrivacyNoticeModal(opts);

    // The modal resolves true through onAccepted; anything else that closes
    // it is a no
    const previousClose = modal.close;
    modal.close = function () {
      previousClose();
      resolve(hasAcceptedPrivacyNotice());
    };
  });
}

// The dot between two footer links. Hidden from a screen reader, which gets
// the links as a list and does not need the punctuation read out
function createFooterSeparator() {
  return UIBuilder.createElement('span', {
    className: 'text-gray-400',
    textContent: '\u00b7',
    'aria-hidden': 'true'
  });
}

// A plain text link, used in the footer
function createPrivacyNoticeLink(className) {
  const link = UIBuilder.createElement('a', {
    className: className,
    textContent: 'Privacy',
    href: '#'
  });
  link.addEventListener('click', function (e) {
    e.preventDefault();
    showPrivacyNoticeModal();
  });
  return link;
}

// =============================================================================
// GLOBAL INTERFACE FUNCTIONS (exported to window for core.js)
// =============================================================================

// Export UI functions to global scope so core.js can call them
window.navigateTo = navigateTo;
window.renderApp = renderApp;
window.updateMapMarkers = updateMapMarkers;
window.updateOwnPositionMarker = updateOwnPositionMarker;
window.updatePlayerPositionMarkers = updatePlayerPositionMarkers;
window.showPlayerPositions = showPlayerPositions;
window.updateScoreboard = updateScoreboard;
window.updateBonusBanner = updateBonusBanner;
window.updateGameStatusText = updateGameStatusText;
window.updateGPSStatusDisplay = updateGPSStatusDisplay;
window.generateQRCode = generateQRCode;
window.showQuizModal = showQuizModal;
window.showQuizOutcome = showQuizOutcome;
window.showCooldownLockout = showCooldownLockout;
window.closeQuizModal = closeQuizModal;
window.updateBaseViewInfo = updateBaseViewInfo;
window.showBaseCaptureAnimation = showBaseCaptureAnimation;
window.showBonusCollectPrompt = showBonusCollectPrompt;
window.updateAnnouncementBadge = updateAnnouncementBadge;
window.refreshAnnouncementPanel = refreshAnnouncementPanel;
window.announcementPanelIsOpen = announcementPanelIsOpen;
window.showAnnouncementPanel = showAnnouncementPanel;

// The privacy notice. core.js checks it before anything asks the browser for
// a position, and host.js puts the same words on the join page.
window.buildPrivacyNoticeContent = buildPrivacyNoticeContent;
window.showPrivacyNoticeModal = showPrivacyNoticeModal;
window.hasAcceptedPrivacyNotice = hasAcceptedPrivacyNotice;
window.recordPrivacyNoticeAccepted = recordPrivacyNoticeAccepted;
window.ensurePrivacyNoticeAccepted = ensurePrivacyNoticeAccepted;
window.pageUsesGPS = pageUsesGPS;
