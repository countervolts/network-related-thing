document.addEventListener('DOMContentLoaded', () => {
    const currentVersionElement = document.getElementById('currentVersion');
    const latestVersionElement = document.getElementById('latestVersion');
    const updateStatusElement = document.getElementById('updateStatus');
    const checkUpdateBtn = document.getElementById('checkUpdateBtn');
    const downloadUpdateBtn = document.getElementById('downloadUpdateBtn');
    const updateProgressContainer = document.getElementById('updateProgressContainer');
    const updateProgressBar = document.getElementById('updateProgressBar');
    const updateProgressText = document.getElementById('updateProgressText');
    
    const versionSelect = document.getElementById('versionSelect');
    const downgradeBtn = document.getElementById('downgradeBtn');

    const versionDisplayElement = document.getElementById('version-display');
    let currentVersion = 'v1.0'; // fallback until loaded from server
    
    let latestVersion = '';
    let latestReleaseUrl = '';
    let downloadUrl = '';
    let allReleases = []; // Stores all releases for the downgrade dropdown
    let allChangelogVersions = []; // Stores all changelog versions for the changelog selector

    // New element for changelog version selection
    const changelogVersionSelect = document.getElementById('changelogVersionSelect');

    async function loadCurrentVersion() {
        try {
            // Fetch version from the dedicated plain text endpoint
            const resp = await fetch('/version.txt');
            if (!resp.ok) throw new Error('Failed to fetch version');
            const text = await resp.text();
            const val = text ? text.replace(/^v/, '') : null;
            if (val !== null) {
                currentVersion = `v${val}`;
                if (versionDisplayElement) versionDisplayElement.textContent = currentVersion;
                if (currentVersionElement) currentVersionElement.textContent = currentVersion.replace(/^v/, '');
            }
        } catch (err) {
            console.error('Failed to load current version from version.txt:', err);
            if (versionDisplayElement && !versionDisplayElement.textContent) {
                versionDisplayElement.textContent = 'v?.?';
            }
        }
    }

    // call early
    loadCurrentVersion();

    async function checkForUpdates() {
        updateStatusElement.textContent = 'Checking for updates...';
        updateStatusElement.className = 'update-status-box checking';
        // ensure currentVersionElement shows the settings version
        currentVersionElement.textContent = currentVersion.replace(/^v/, '');
        downloadUpdateBtn.disabled = true;
        
        try {
            // Add a timestamp to prevent caching
            const timestamp = new Date().getTime();
            const response = await fetch(`https://api.github.com/repos/countervolts/network-related-thing/releases/latest?t=${timestamp}`);
            const releaseData = await response.json();
            
            if (response.ok) {
                latestVersion = releaseData.tag_name;
                latestVersionElement.textContent = latestVersion.replace(/^v/, '');
                
                // Check if there's a new version available
                const isNewer = compareVersions(latestVersion, currentVersion);
                latestReleaseUrl = releaseData.html_url;
                
                // Find the server.exe download URL
                const serverExeAsset = releaseData.assets.find(asset => asset.name === 'server.exe');
                downloadUrl = serverExeAsset ? serverExeAsset.browser_download_url : '';
                
                if (isNewer) {
                    updateStatusElement.textContent = 'Update Available';
                    updateStatusElement.className = 'update-status-box update-available';
                    downloadUpdateBtn.disabled = false;
                } else {
                    const isDevBuild = compareVersions(currentVersion, latestVersion);
                    if (isDevBuild) {
                        updateStatusElement.textContent = 'Dev Build';
                        updateStatusElement.className = 'update-status-box dev-build';
                    } else {
                        updateStatusElement.textContent = 'Up to Date';
                        updateStatusElement.className = 'update-status-box up-to-date';
                    }
                    downloadUpdateBtn.disabled = true;
                }
                
                // Load only the latest changelog by default after update check
                loadChangelog('latest');
                
                return true;
            } else {
                throw new Error(`GitHub API Error: ${releaseData.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Failed to check for updates:', error);
            updateStatusElement.textContent = 'Update Check Failed';
            updateStatusElement.className = 'update-status-box error';
            return false;
        }
    }
    
    // Refactored loadChangelog to accept a version or 'latest'
    async function loadChangelog(versionToLoad = 'latest') {
        const changelogContainer = document.getElementById('changelogContainer');
        changelogContainer.innerHTML = '<div class="loading">Loading changelog...</div>';
        
        let fetchUrl = `/updater/changelog`;
        if (versionToLoad === 'latest') {
            fetchUrl += `?latest=true`;
        } else if (versionToLoad && versionToLoad !== 'all') { // 'all' means no specific filter
            fetchUrl += `?version=${versionToLoad}`;
        }
        // If versionToLoad is 'all' or undefined, fetch all versions (no query params needed for /updater/changelog)

        try {
            const response = await fetch(fetchUrl);
            if (!response.ok) {
                throw new Error('Failed to load changelog');
            }
            const data = await response.json();
            // Store all changelog versions for the selector, if we fetched all
            if (versionToLoad === 'all' || !versionToLoad) { // if fetching all or initial call without specific version
                allChangelogVersions = data;
            }

            if (!data || data.length === 0) {
                changelogContainer.innerHTML = '<p>No changelog information available.</p>';
                populateChangelogVersionSelector(allChangelogVersions, versionToLoad); // Still try to populate selector
                return;
            }
            
            let html = '';
            
            // Process each version
            data.forEach(version => {
                let versionClass = version.isLatest ? 'changelog-version latest' : 'changelog-version';
                html += `<div class="${versionClass}">
                            <h3>${version.version} <span class="changelog-date">Released: ${version.date}</span></h3>`; // Changed date format
                
                if (version.isLatest) {
                    html += `<div class="latest-badge"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-zap"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg> LATEST</div>`; // Added icon to badge
                }
                
                // Process each section
                version.sections.forEach(section => {
                    html += `<h4>${section.title}</h4>
                             <ul>`;
                    
                    // Process each item, which is now an object { text: "...", subItems: [...] }
                    section.items.forEach(itemObj => {
                        let primaryItemText = itemObj.text;
                        
                        // Apply markdown formatting to the primary item text
                        let formattedPrimaryItem = primaryItemText.replace(/`(.*?)`/g, '<code>$1</code>');
                        formattedPrimaryItem = formattedPrimaryItem.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
                        formattedPrimaryItem = formattedPrimaryItem.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

                        html += `<li>${formattedPrimaryItem}`;

                        // Check for and render sub-items
                        if (itemObj.subItems && itemObj.subItems.length > 0) {
                            html += `<ul class="changelog-sub-items">`;
                            itemObj.subItems.forEach(subItemText => {
                                // Apply markdown formatting to sub-item text as well
                                let formattedSubItem = subItemText.replace(/`(.*?)`/g, '<code>$1</code>');
                                formattedSubItem = formattedSubItem.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
                                formattedSubItem = formattedSubItem.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                                html += `<li>${formattedSubItem}</li>`;
                            });
                            html += `</ul>`;
                        }
                        
                        html += `</li>`;
                    });
                    
                    html += `</ul>`;
                });
                
                html += `</div>`;
            });
            
            changelogContainer.innerHTML = html;
            populateChangelogVersionSelector(allChangelogVersions, versionToLoad); // Populate selector after loading
            
        } catch (error) {
            console.error('Error loading changelog:', error);
            changelogContainer.innerHTML = '<p class="error">Error loading changelog information.</p>';
            populateChangelogVersionSelector([], versionToLoad); // Try to populate selector even on error
        }
    }

    // Function to populate the changelog version selector
    async function populateChangelogVersionSelector(changelogData, selectedVersion = 'latest') {
        changelogVersionSelect.innerHTML = ''; // Clear existing options

        // Fetch all changelog versions if not already available
        if (!changelogData || changelogData.length === 0) {
            try {
                const response = await fetch('/updater/changelog'); // Fetch all changelog versions
                if (!response.ok) throw new Error('Failed to fetch all changelog versions');
                changelogData = await response.json();
                allChangelogVersions = changelogData; // Update the global cache
            } catch (error) {
                console.error('Error fetching all changelog versions for selector:', error);
                changelogVersionSelect.innerHTML = '<option value="latest">Error loading versions</option>';
                changelogVersionSelect.disabled = true;
                return;
            }
        }
        
        // Add "Latest Version" option
        const latestOption = document.createElement('option');
        latestOption.value = 'latest';
        latestOption.textContent = 'Latest Version';
        changelogVersionSelect.appendChild(latestOption);

        // Add other versions to the dropdown
        changelogData.forEach(version => {
            // Only add if it's not the exact same as the "Latest Version" we already added
            if (changelogData[0] && version.version !== changelogData[0].version) {
                const option = document.createElement('option');
                option.value = version.version;
                option.textContent = version.version;
                changelogVersionSelect.appendChild(option);
            }
        });

        // Set the selected value in the dropdown
        if (selectedVersion === 'latest' && changelogData.length > 0) {
            changelogVersionSelect.value = 'latest';
        } else if (selectedVersion) {
            // Find the option with the matching value and select it
            const optionExists = Array.from(changelogVersionSelect.options).some(option => option.value === selectedVersion);
            if (optionExists) {
                changelogVersionSelect.value = selectedVersion;
            } else {
                changelogVersionSelect.value = 'latest'; // Fallback if specific version not found
            }
        } else {
            changelogVersionSelect.value = 'latest'; // Default fallback
        }
        
        changelogVersionSelect.disabled = false;
    }


    async function loadAllReleases() {
        try {
            const response = await fetch('/updater/releases');
            if (!response.ok) {
                throw new Error('Failed to fetch releases');
            }
            allReleases = await response.json();
            
            versionSelect.innerHTML = '';
            if (allReleases.length > 0) {
                allReleases.forEach(release => {
                    const option = document.createElement('option');
                    option.value = release.download_url;
                    
                    let releaseDate = '';
                    if (release.published_at) {
                        releaseDate = ` - ${new Date(release.published_at).toLocaleDateString()}`;
                    }

                    let label = release.version;
                    if (release.version === latestVersion) {
                        label += ' (Latest)';
                    }
                    if (release.version === currentVersion) {
                        if (currentVersion !== latestVersion) { // Avoid duplicating "Current" if it's also latest
                            label += ' (Current)';
                        }
                    }
                    
                    // Disable options that are the current version or newer than the current version.
                    // `compareVersions(a, b)` returns true if `a` is newer than `b`.
                    const isNewerThanCurrent = compareVersions(release.version, currentVersion);
                    if (release.version === currentVersion || isNewerThanCurrent) {
                        option.disabled = true;
                    }

                    option.textContent = label + releaseDate;
                    versionSelect.appendChild(option);
                });
                
                versionSelect.disabled = false;
                downgradeBtn.disabled = false;
            } else {
                versionSelect.innerHTML = '<option>No versions found</option>';
            }
        } catch (error) {
            console.error('Error loading releases:', error);
            versionSelect.innerHTML = '<option>Error loading versions</option>';
            versionSelect.disabled = true;
            downgradeBtn.disabled = true;
        }
    }
    
    // Compare version strings (returns true if latest is newer than current)
    function compareVersions(latest, current) {
        const latestVer = latest.replace(/^v/, '');
        const currentVer = current.replace(/^v/, '');
        
        const latestParts = latestVer.split('.').map(Number);
        const currentParts = currentVer.split('.').map(Number);
        
        for (let i = 0; i < Math.max(latestParts.length, currentParts.length); i++) {
            const latestPart = i < latestParts.length ? latestParts[i] : 0;
            const currentPart = i < currentParts.length ? currentParts[i] : 0;
            
            if (latestPart > currentPart) return true;
            if (latestPart < currentPart) return false;
        }
        
        return false; // Versions are equal
    }
    
    async function downloadVersion(url, version) {
        if (!url) {
            showNotification('Download URL not available.', 'error');
            return;
        }
        
        updateProgressContainer.style.display = 'block';
        updateProgressBar.style.width = '0%';
        updateProgressText.textContent = `Starting download for ${version}...`;
        downloadUpdateBtn.disabled = true;
        downgradeBtn.disabled = true;
        
        try {
            // Simulate progress updates while downloading
            let progress = 0;
            const progressInterval = setInterval(() => {
                progress += 5;
                if (progress <= 90) {
                    updateProgressBar.style.width = `${progress}%`;
                    updateProgressText.textContent = `Downloading... ${progress}%`;
                }
            }, 200);
            
            // Send request to the server to handle the download
            const response = await fetch('/updater/download', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    url: url,
                    version: version
                })
            });
            
            clearInterval(progressInterval);
            const result = await response.json();
            
            if (response.ok && result.success) {
                updateProgressBar.style.width = '100%';
                updateProgressText.textContent = 'Download complete!';
                showNotification(`Update downloaded. Restart the application to apply the update.`, 'success');
                
                // Add restart button
                const restartBtn = document.createElement('button');
                restartBtn.className = 'update-btn check-btn';
                restartBtn.style.marginTop = '10px';
                restartBtn.textContent = 'Restart Now';
                restartBtn.addEventListener('click', async () => {
                    try {
                        updateProgressText.textContent = 'Restarting application...';
                        await fetch('/updater/restart', { method: 'POST' });
                        showNotification('Restarting application...', 'info');
                    } catch (error) {
                        console.error('Failed to restart application:', error);
                        showNotification('Failed to restart application', 'error');
                    }
                });
                
                updateProgressContainer.appendChild(restartBtn);
            } else {
                throw new Error(result.error || 'Download failed');
            }
        } catch (error) {
            console.error('Download error:', error);
            updateProgressText.textContent = 'Download failed. ' + error.message;
            updateProgressBar.style.width = '0%';
            updateProgressBar.className = 'progress-bar error';
            showNotification('Failed to download update. See console for details.', 'error');
            downloadUpdateBtn.disabled = false;
            downgradeBtn.disabled = false;
        }
    }
    
    function showNotification(message, type = 'info') {
        const container = document.getElementById('notificationContainer');
        if (!container) {
            console.error('Notification container not found!');
            return;
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => {
                if (container.contains(notification)) {
                    container.removeChild(notification);
                }
            }, 500);
        }, 5000);
    }
    
    // Event listeners
    checkUpdateBtn.addEventListener('click', () => {
        checkForUpdates(); // This will internally call loadChangelog('latest')
    });
    downloadUpdateBtn.addEventListener('click', () => downloadVersion(downloadUrl, latestVersion));
    downgradeBtn.addEventListener('click', () => {
        const selectedUrl = versionSelect.value;
        const selectedVersion = versionSelect.options[versionSelect.selectedIndex].text.split(' ')[0];
        downloadVersion(selectedUrl, selectedVersion);
    });

    // Event listener for the new changelog version selector
    changelogVersionSelect.addEventListener('change', (event) => {
        loadChangelog(event.target.value);
    });

    // Allow clicking the latest version number to select "Latest Version" in the changelog dropdown
    latestVersionElement.addEventListener('click', () => {
        if (changelogVersionSelect) {
            changelogVersionSelect.value = 'latest';
            loadChangelog('latest'); // Ensure the changelog updates if it was showing an older version
        }
    });
    
    // Check for updates when the page loads
    document.addEventListener('DOMContentLoaded', () => {
        if (window.location.hash === '#updater') {
            setTimeout(checkForUpdates, 500); // This will call loadChangelog('latest')
            loadAllReleases(); // For the downgrade dropdown
        }
    });
    
    // Check when switching to the updater tab
    document.getElementById('updaterTab').addEventListener('click', () => {
        loadCurrentVersion();
        setTimeout(checkForUpdates, 500); // This will call loadChangelog('latest')
        loadAllReleases(); // For the downgrade dropdown
    });
});