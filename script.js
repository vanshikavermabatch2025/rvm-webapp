$(document).ready(function() {
    // Application state
    let session = {
        items: [],
        totalValue: 0,
        totalPoints: 0,
        selectedItemType: null
    };

    // Item types configuration
    const itemTypes = {
        'plastic-bottle': { name: 'Plastic Bottle', icon: '🍶' },
        'glass-bottle': { name: 'Glass Bottle', icon: '🍺' },
        'aluminum-can': { name: 'Aluminum Can', icon: '🔵' }
    };

    // Local Storage functions
    function saveToLocalStorage() {
        localStorage.setItem('rvmSession', JSON.stringify(session));
    }

    function loadFromLocalStorage() {
        const savedSession = localStorage.getItem('rvmSession');
        if (savedSession) {
            const parsedSession = JSON.parse(savedSession);
            // Convert timestamp strings back to Date objects
            parsedSession.items.forEach(item => {
                item.timestamp = new Date(item.timestamp);
            });
            session = parsedSession;
        }
    }

    function clearLocalStorage() {
        localStorage.removeItem('rvmSession');
    }

    // Initialize the application
    function init() {
        loadFromLocalStorage();
        updateDisplay();
        loadHistoryFromSession();
        bindEvents();
    }

    // Load history from session data
    function loadHistoryFromSession() {
        if (session.items.length > 0) {
            $('#history-list').empty();
            session.items.forEach(item => {
                addToHistoryDisplay(item);
            });
        }
    }

    // Bind event handlers
    function bindEvents() {
        // Item type selection
        $('.item-btn').on('click', function() {
            $('.item-btn').removeClass('selected');
            $(this).addClass('selected');
            session.selectedItemType = {
                type: $(this).data('type'),
                value: parseFloat($(this).data('value')),
                points: parseInt($(this).data('points'))
            };
            updateDepositSlot();
        });

        // Deposit slot click
        $('#deposit-slot').on('click', function() {
            if (session.selectedItemType) {
                depositItem();
            } else {
                alert('Please select an item type first!');
            }
        });

        // Action buttons
        $('#print-receipt').on('click', showReceipt);
        $('#redeem-voucher').on('click', showVoucher);
        $('#clear-session').on('click', clearSession);
        $('#download-receipt').on('click', printReceipt);

        // Modal close buttons
        $('.close').on('click', function() {
            $(this).closest('.modal').addClass('hidden');
        });

        // Close modal when clicking outside
        $('.modal').on('click', function(e) {
            if (e.target === this) {
                $(this).addClass('hidden');
            }
        });
    }

    // Update deposit slot appearance
    function updateDepositSlot() {
        const slot = $('#deposit-slot');
        if (session.selectedItemType) {
            const itemConfig = itemTypes[session.selectedItemType.type];
            slot.addClass('active');
            slot.find('p').text(`${itemConfig.icon} Insert ${itemConfig.name} Here`);
        } else {
            slot.removeClass('active');
            slot.find('p').text('💡 Insert Item Here');
        }
    }

    // Simulate item deposit
    function depositItem() {
        if (!session.selectedItemType) return;

        // Show processing animation
        $('#deposit-slot p').hide();
        $('#processing').removeClass('hidden');

        // Simulate processing time
        setTimeout(function() {
            // Add item to session
            const item = {
                type: session.selectedItemType.type,
                value: session.selectedItemType.value,
                points: session.selectedItemType.points,
                timestamp: new Date()
            };

            session.items.push(item);
            session.totalValue += item.value;
            session.totalPoints += item.points;

            // Save to local storage
            saveToLocalStorage();

            // Update display
            updateDisplay();
            addToHistoryDisplay(item);

            // Hide processing animation
            $('#processing').addClass('hidden');
            $('#deposit-slot p').show();

            // Show success message
            showSuccessMessage(item);

            // Reset selection
            $('.item-btn').removeClass('selected');
            session.selectedItemType = null;
            updateDepositSlot();

        }, 2000); // 2 second processing time
    }

    // Show success message
    function showSuccessMessage(item) {
        const itemConfig = itemTypes[item.type];
        const message = `${itemConfig.icon} ${itemConfig.name} deposited successfully!\n+₹${item.value.toFixed(2)} • +${item.points} points`;
        
        // Create and show temporary success notification
        const notification = $(`
            <div class="success-notification">
                <p>${message.replace('\n', '<br>')}</p>
            </div>
        `);
        
        $('body').append(notification);
        
        setTimeout(() => {
            notification.fadeOut(500, () => notification.remove());
        }, 3000);
    }

    // Update main display
    function updateDisplay() {
        $('#item-count').text(session.items.length);
        $('#total-value').text(`₹${session.totalValue.toFixed(2)}`);
        $('#eco-points').text(session.totalPoints);

        // Enable/disable action buttons
        const hasItems = session.items.length > 0;
        $('#print-receipt').prop('disabled', !hasItems);
        $('#redeem-voucher').prop('disabled', !hasItems);
    }

    // Add item to transaction history display
    function addToHistoryDisplay(item) {
        const itemConfig = itemTypes[item.type];
        const timeStr = item.timestamp.toLocaleTimeString();
        
        const historyItem = $(`
            <div class="history-item">
                <div>
                    <span>${itemConfig.icon} ${itemConfig.name}</span>
                    <small style="display: block; color: #666;">${timeStr}</small>
                </div>
                <div>
                    <strong>₹${item.value.toFixed(2)}</strong>
                    <small style="display: block; color: #4CAF50;">${item.points} pts</small>
                </div>
            </div>
        `);

        // Remove "no transactions" message if it exists
        $('.no-transactions').remove();
        
        // Add to top of history list
        $('#history-list').prepend(historyItem);
    }

    // Show receipt modal
    function showReceipt() {
        if (session.items.length === 0) return;

        const receiptContent = generateReceiptContent();
        $('#receipt-content').html(receiptContent);
        $('#receipt-modal').removeClass('hidden');
    }

    // Generate receipt content
    function generateReceiptContent() {
        const now = new Date();
        let content = `
            <div style="text-align: center; margin-bottom: 20px;">
                <h3>🌱 ECOWARD RVM RECEIPT</h3>
                <p>Date: ${now.toLocaleDateString()}</p>
                <p>Time: ${now.toLocaleTimeString()}</p>
                <hr style="margin: 15px 0;">
            </div>
        `;

        // Group items by type
        const itemCounts = {};
        session.items.forEach(item => {
            if (!itemCounts[item.type]) {
                itemCounts[item.type] = { count: 0, totalValue: 0, totalPoints: 0 };
            }
            itemCounts[item.type].count++;
            itemCounts[item.type].totalValue += item.value;
            itemCounts[item.type].totalPoints += item.points;
        });

        // Add items to receipt
        Object.keys(itemCounts).forEach(type => {
            const itemConfig = itemTypes[type];
            const data = itemCounts[type];
            content += `
                <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                    <span>${itemConfig.icon} ${itemConfig.name} x${data.count}</span>
                    <span>₹${data.totalValue.toFixed(2)}</span>
                </div>
            `;
        });

        content += `
            <hr style="margin: 15px 0;">
            <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 1.1em;">
                <span>TOTAL VALUE:</span>
                <span>₹${session.totalValue.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: bold; color: #4CAF50;">
                <span>ECO POINTS:</span>
                <span>${session.totalPoints}</span>
            </div>
            <hr style="margin: 15px 0;">
            <div style="text-align: center; font-size: 0.9em; color: #666;">
                <p>Thank you for recycling!</p>
                <p>Receipt ID: RVM-${Date.now()}</p>
            </div>
        `;

        return content;
    }

    // Show voucher modal
    function showVoucher() {
        if (session.items.length === 0) return;

        const voucherContent = generateVoucherContent();
        $('#voucher-content').html(voucherContent);
        $('#voucher-modal').removeClass('hidden');
    }

    // Generate voucher content
    function generateVoucherContent() {
        const voucherCode = 'ECO' + Math.random().toString(36).substr(2, 8).toUpperCase();
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30);

        return `
            <h2 style="color: #4CAF50; margin-bottom: 20px;">🎫 REWARD VOUCHER</h2>
            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                <h3 style="color: #333;">Voucher Code</h3>
                <div style="font-family: monospace; font-size: 1.5em; font-weight: bold; color: #4CAF50; margin: 10px 0;">
                    ${voucherCode}
                </div>
                <p><strong>Value:</strong> ₹${session.totalValue.toFixed(2)}</p>
                <p><strong>Eco Points:</strong> ${session.totalPoints}</p>
                <p><strong>Valid Until:</strong> ${expiryDate.toLocaleDateString()}</p>
            </div>
            <p style="font-size: 0.9em; color: #666;">
                Present this voucher at participating stores or use online with the code above.
            </p>
        `;
    }

    // Print receipt using browser functionality
    function printReceipt() {
        const now = new Date();
        const receiptId = `RVM-${Date.now()}`;
        
        // Group items by type
        const itemCounts = {};
        session.items.forEach(item => {
            if (!itemCounts[item.type]) {
                itemCounts[item.type] = { count: 0, totalValue: 0, totalPoints: 0 };
            }
            itemCounts[item.type].count++;
            itemCounts[item.type].totalValue += item.value;
            itemCounts[item.type].totalPoints += item.points;
        });

        // Generate print content
        let printContent = `
            <div class="print-receipt">
                <div class="print-header">
                    <h1>🌱 ECOWARD RVM RECEIPT</h1>
                    <p>Reverse Vending Machine</p>
                </div>
                
                <div class="print-info">
                    <div>
                        <strong>Date:</strong> ${now.toLocaleDateString()}<br>
                        <strong>Time:</strong> ${now.toLocaleTimeString()}
                    </div>
                    <div>
                        <strong>Receipt ID:</strong> ${receiptId}
                    </div>
                </div>
                
                <div class="print-items">
                    <h3>Items Deposited</h3>
        `;

        // Add items
        Object.keys(itemCounts).forEach(type => {
            const itemConfig = itemTypes[type];
            const data = itemCounts[type];
            printContent += `
                <div class="print-item">
                    <span>${itemConfig.icon} ${itemConfig.name} x${data.count}</span>
                    <span>₹${data.totalValue.toFixed(2)}</span>
                </div>
            `;
        });

        printContent += `
                </div>
                
                <div class="print-totals">
                    <div class="print-total-row main">
                        <span>TOTAL VALUE:</span>
                        <span>₹${session.totalValue.toFixed(2)}</span>
                    </div>
                    <div class="print-total-row points">
                        <span>ECO POINTS EARNED:</span>
                        <span>${session.totalPoints}</span>
                    </div>
                </div>
                
                <div class="print-footer">
                    <p><strong>Thank you for recycling!</strong></p>
                    <p>Help save the environment, one bottle at a time.</p>
                    <p>Visit www.ecoward.com for more information</p>
                    <p style="margin-top: 15px; font-size: 10px;">
                        This receipt can be used as proof of recycling activity.
                    </p>
                </div>
            </div>
        `;

        // Set print content and trigger print
        $('#print-receipt-container').html(printContent);
        
        // Small delay to ensure content is rendered
        setTimeout(() => {
            window.print();
        }, 100);
    }

    // Clear current session
    function clearSession() {
        if (session.items.length === 0) {
            alert('No items to clear!');
            return;
        }

        if (confirm('Are you sure you want to clear the current session? This will remove all deposited items and clear saved data.')) {
            session = {
                items: [],
                totalValue: 0,
                totalPoints: 0,
                selectedItemType: null
            };

            // Clear local storage
            clearLocalStorage();

            updateDisplay();
            $('#history-list').html('<p class="no-transactions">No transactions yet</p>');
            $('.item-btn').removeClass('selected');
            updateDepositSlot();

            alert('Session cleared successfully!');
        }
    }

    // Add auto-save functionality
    function autoSave() {
        saveToLocalStorage();
    }

    // Save data every 30 seconds
    setInterval(autoSave, 30000);

    // Save data when page is about to unload
    $(window).on('beforeunload', function() {
        saveToLocalStorage();
    });

    // Add CSS for success notification
    $('<style>').text(`
        .success-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        }
        
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `).appendTo('head');

    // Initialize the application
    init();
});