# Organizer – luồng, hàm liên quan & lược đồ tuần tự (đối chiếu code thật)
Lifeline: :Organizer · :UI · :Controller (gồm service) · :Database. Nạp tiền thêm :Payment Gateway.
Mọi API Organizer đi qua `authenticate` + `authorize("ORGANIZER")` (401/403). Tên hàm UI→Controller là tên thật (FE services trùng BE). Ví/ngân hàng dùng `wallet.controller`/`bankAccount.controller`.

## PHẦN 1. LUỒNG & HÀM THẬT

| Use case | UI (FE) | Hàm gọi BE (FE = BE) | Service/Prisma chính |
|---|---|---|---|
| Xem danh sách, Tìm kiếm sự kiện | EventManagementPage: useEffect `fetchEvents`, `handleKeywordChange/StatusChange/CategoryChange/Reset` | `getCategories`, `getEvents({page,keyword,status,categoryId})`, `getEventStats` | `event.findMany`, `event.count` |
| Xem chi tiết sự kiện | EventTable `handleView` → `openEventDetail`; EventDetailModal | `getEventDetail(id)`, rồi `getSeatMapDetail(seatMapId)` nếu có sơ đồ | `event.findFirst`, `seatMap.findFirst` |
| Thêm sự kiện | EventFormModal (3 bước) `handleSubmit(action)` | `uploadEventImage` → `createEvent` → `createSession` (mỗi suất) → `submitEvent` (nếu "Gửi duyệt") | `event.create`, `syncTicketTypesForEvent`, `eventSession.create`+`ticketType.create`, `event.update(status PENDING)` |
| Chỉnh sửa sự kiện | EventTable `handleEdit` → `openEventDetail(event,"edit")`; EventFormModal (isEdit) | `getEventDetail` → `uploadEventImage` → `updateEvent(id,payload)` → `submitEvent` (nếu "Gửi duyệt"); suất diễn: `checkTimeConflict`, `createSession`/`updateSession`/`deleteSession` | `event.findFirst`, `event.update` |
| Xóa sự kiện | EventTable `handleDelete` → EventDeleteModal `handleDelete` | `deleteEvent(id)` | `event.deleteMany` (DRAFT/REJECTED) |
| Tạo sơ đồ | useSeatMaps `openCreate` → SeatMapEditor → `handleSave` | `createSeatMap(payload)` | `seatMap.findFirst`, `$transaction{seatMap.create, createZonesForSeatMap}` |
| Chỉnh sửa sơ đồ | useSeatMaps `openEdit` → `handleSave` | `updateSeatMap(id,payload)` | `seatMap.findFirst`, `replaceZonesForSeatMap`, `seatMap.update` |
| Xóa sơ đồ | useSeatMaps `setDeleteTarget` → `handleDelete` | `deleteSeatMap(id)` | `seatMap.findFirst(include events)`, `seatMap.delete` |
| Xem chi tiết sơ đồ | Tab sơ đồ trong EventDetailModal (`loadSeatMap`) | `getSeatMapDetail(id)` | `seatMap.findFirst(include zones, seats)` |
| Tìm kiếm vé | TicketManagementPage: chọn sự kiện, `handleSearch`, lọc status | `getEvents` (nạp dropdown), `getEventTickets(eventId,{page,pageSize,keyword,status})` + `getEventTicketStats(eventId)` | `ticket.findMany` (keyword → ticketCode), `ticket.count`, `user.findMany` |
| Xem chi tiết vé | click dòng vé (`selectedTicketId`) | `getTicketDetail(ticketId)` | `ticket.findFirst`, `user.findUnique` |
| Xem lịch sử giao dịch & số dư | WalletPage `loadWallet` | `getMyWallet({page,type})` → BE `getWalletOverview` | `ensureWallet`, `walletTransaction.findMany/count`, `withdrawRequest`, `walletTopup` |
| Xem chi tiết giao dịch | WalletPage → TransactionDetailModal | **Không gọi BE**: hiển thị dữ liệu dòng giao dịch đã tải. (Riêng yêu cầu rút: WithdrawDetailPanel → `getWithdrawalDetail(id)` → BE `withdrawalDetail`→`getWithdrawRequest`) | `withdrawRequest.findFirst` (chỉ với chi tiết yêu cầu rút) |
| Thêm tài khoản NH | BankAccountFormModal `handleSubmit` | `createBankAccount(payload)` | `userBankAccount.count/findFirst/create` |
| Sửa tài khoản NH | BankAccountFormModal `handleSubmit` | `updateBankAccount(id,payload)` | `getOwnedBankAccount`, `userBankAccount.findFirst/update` |
| Xóa tài khoản NH | BankAccountsPage `handleDelete`; đặt mặc định `handleMakeDefault` → `setDefaultBankAccount` | `deleteBankAccount(id)` | `userBankAccount.delete` (+`update` TK mặc định mới) |
| Tạo yêu cầu rút tiền | WithdrawRequestModal `handleSubmit` | `listBankAccounts`, `getWithdrawPolicy`, `createWithdrawal({bankAccountId,amount,note,idempotencyKey})` → BE `requestWithdraw` | `withdrawRequest.findUnique/count`, `userBankAccount.findFirst`, `$transaction{wallet.updateMany(frozenBalance+), withdrawRequest.create(PENDING), walletTransaction.create}`. ORGANIZER → `requiresApproval = true` (chờ Admin duyệt); USER → `processPayout` tự động |
| Nạp tiền vào ví | TopupWalletModal `handleSubmit` (SePay hoặc PayOS); WalletPage useEffect `?topup=` | `createTopup` (SePay: form POST sang cổng) hoặc `createTopupPayos` (redirect `checkoutUrl`); khi quay về: `syncTopupPayos` + `syncTopup` | `walletTopup.create(PENDING)`; hoàn tất: `completeTopup` → `walletTopup.updateMany(PAID)` + `creditWallet` (`wallet.update`, `walletTransaction.create`) |

---
## PHẦN 2. LƯỢC ĐỒ (dán từng khối vào https://mermaid.live)

### 2.1 Xem danh sách & Tìm kiếm sự kiện
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Management UI
  participant C as :OrganizerEventController
  participant DB as :Database: events
  O->>UI: openEventManagement()
  UI->>C: getCategories()
  C-->>UI: return categories
  UI->>C: getEvents(page, keyword, status, categoryId)
  C->>DB: event.findMany(organizerId, name contains keyword, status, categoryId) + event.count()
  DB-->>C: return events, total
  C-->>UI: return events, pagination
  UI->>C: getEventStats()
  C->>DB: event.count by status
  DB-->>C: return stats
  C-->>UI: return stats
  UI-->>O: displayEventList(), displayStats()
  O->>UI: fillKeyword(keyword) / chooseStatus / chooseCategory
  UI->>C: getEvents(page = 1, keyword, status, categoryId)
  alt [status invalid]
    C-->>UI: return error 400
    UI-->>O: show error message
  else [valid]
    C->>DB: event.findMany(where) + event.count()
    DB-->>C: return events, total
    C-->>UI: return events, pagination
    UI-->>O: displayEventList() (rỗng nếu không có kết quả)
  end
```

### 2.2 Xem chi tiết sự kiện
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Detail UI
  participant C as :OrganizerEventController
  participant DB as :Database: events
  O->>UI: clickViewEvent(event) → handleView()
  UI->>C: getEventDetail(eventId)
  C->>DB: event.findFirst(id, organizerId)
  DB-->>C: return event
  alt [event null]
    C-->>UI: return error 404
    UI-->>O: show "Không thể tải chi tiết sự kiện"
  else [event exists]
    C-->>UI: return eventDetail
    UI-->>O: openEventDetailModal()
    opt [event.seatMapId]
      UI->>C: getSeatMapDetail(seatMapId)
      C->>DB: seatMap.findFirst(id, organizerId)
      DB-->>C: return seatMap
      C-->>UI: return seatMap
      UI-->>O: displaySeatMapPreview()
    end
  end
```

### 2.3 Thêm sự kiện (một form `EventFormModal`, chia 3 bước nhập nhưng chỉ gửi một lần)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Form UI
  participant C as :OrganizerEventController
  participant DB as :Database: events
  O->>UI: clickCreateEvent()
  UI-->>O: openEventFormModal()
  O->>UI: fillEventForm(name, slug, category, location, startAt, endAt, sessions, images, seatMap, ...)
  O->>UI: clickSaveDraft() / clickSubmitForApproval() → handleSubmit(action)
  alt [thiếu tên / slug / danh mục / thời gian hoặc suất diễn ngoài khung sự kiện]
    UI-->>O: showStepError() quay về bước lỗi
  else [validateStep OK]
    opt [có chọn ảnh]
      UI->>C: uploadEventImage(file, "vticket/events") ×2
      C-->>UI: return url
    end
    UI->>C: createEvent(payload)
    C->>DB: category.findUnique + event.findUnique(slug) + seatMap.findUnique(seatMapId)
    DB-->>C: return category, slug check, seatMap
    alt [name/location empty, startAt >= endAt, saleStart >= saleEnd, category/seatMap invalid]
      C-->>UI: return error 400/404
      UI-->>O: show error message
    else [slug đã tồn tại]
      C-->>UI: return error 409
      UI-->>O: show "Slug đã tồn tại" (về bước 1)
    else [valid]
      C->>DB: event.create(status = DRAFT) + syncTicketTypesForEvent()
      DB-->>C: return newEvent
      C-->>UI: return newEvent (id)
      loop [mỗi suất diễn chưa lưu]
        UI->>C: createSession(eventId, startAt, endAt)
        C->>DB: eventSession.findFirst(trùng giờ) + eventSession.create + ticketType.create
        DB-->>C: return session
        C-->>UI: return session
      end
      alt [action = DRAFT]
        UI-->>O: show "Đã lưu sự kiện dưới dạng bản nháp"
      else [action = PENDING]
        UI->>C: submitEvent(eventId)
        C->>DB: event.findFirst + (seatMap.updateMany) + event.update(status = PENDING)
        DB-->>C: return event
        C-->>UI: return event
        UI-->>O: show "Đã gửi sự kiện đến Admin để phê duyệt"
      end
    end
  end
```

### 2.4 Chỉnh sửa sự kiện
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Form UI
  participant C as :OrganizerEventController
  participant DB as :Database: events
  O->>UI: clickEditEvent(event) → handleEdit()
  UI->>C: getEventDetail(eventId)
  C->>DB: event.findFirst(id, organizerId)
  DB-->>C: return event
  C-->>UI: return eventDetail
  UI-->>O: openEventFormModal(isEdit)
  opt [sửa suất diễn]
    O->>UI: addSession / editSession / deleteSession
    UI->>C: checkTimeConflict(eventId, startAt, endAt)
    UI->>C: createSession / updateSession / deleteSession(eventId, ...)
    C->>DB: eventSession.create / update / delete
    DB-->>C: return result
  end
  O->>UI: fillNewInfo() + clickSave / clickSubmitForApproval → handleSubmit(action)
  opt [có chọn ảnh mới]
    UI->>C: uploadEventImage(file, "vticket/events")
    C-->>UI: return url
  end
  UI->>C: updateEvent(eventId, payload)
  C->>DB: event.findFirst(id, organizerId)
  DB-->>C: return event
  alt [event null]
    C-->>UI: return error 404
    UI-->>O: show error message
  else [status not DRAFT / REJECTED]
    C-->>UI: return error 400
    UI-->>O: show "Chỉ có thể chỉnh sửa sự kiện ở trạng thái bản nháp hoặc bị từ chối"
  else [dữ liệu sai hoặc suất diễn nằm ngoài khung thời gian]
    C-->>UI: return error 400/409
    UI-->>O: show error message
  else [valid]
    C->>DB: event.update(data)
    DB-->>C: return updatedEvent
    C-->>UI: return updatedEvent
    alt [action = PENDING]
      UI->>C: submitEvent(eventId)
      C->>DB: event.update(status = PENDING)
      C-->>UI: return event
      UI-->>O: show "Đã gửi sự kiện đến Admin để phê duyệt"
    else [lưu thường]
      UI-->>O: show "Cập nhật sự kiện thành công"
    end
  end
```

### 2.5 Xóa sự kiện
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Management UI
  participant C as :OrganizerEventController
  participant DB as :Database: events
  O->>UI: clickDeleteEvent(event) → handleDelete()
  UI-->>O: show EventDeleteModal (confirm)
  O->>UI: confirmDelete()
  UI->>C: deleteEvent(eventId)
  C->>DB: event.deleteMany(id, organizerId, status in DRAFT / REJECTED)
  DB-->>C: return count
  alt [count = 0]
    C-->>UI: return error 404
    UI-->>O: show "Không tìm thấy sự kiện hoặc bạn không có quyền xóa sự kiện này"
  else [count > 0]
    C-->>UI: return success
    UI-->>O: show "Xóa sự kiện thành công" + refresh list
  end
```

### 2.6 Tạo sơ đồ (tab Sơ đồ – SeatMapEditor)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Seat Map Editor UI
  participant C as :OrganizerSeatMapController
  participant DB as :Database: seatMaps
  O->>UI: clickCreateSeatMap() → openCreate()
  O->>UI: designSeatMap(name, zones, seats, canvas)
  O->>UI: clickSave() → handleSave(payload)
  UI->>C: createSeatMap(name, status, canvasWidth, canvasHeight, zones)
  alt [name empty]
    C-->>UI: return error 400
    UI-->>O: show "Không thể lưu sơ đồ sự kiện"
  else [valid name]
    C->>DB: seatMap.findFirst(organizerId, name insensitive)
    DB-->>C: return existingSeatMap
    alt [name exists]
      C-->>UI: return error 409
      UI-->>O: show "Tên sơ đồ đã tồn tại"
    else [name unique]
      C->>DB: $transaction{ seatMap.create + createZonesForSeatMap (zone.create, seat.create) }
      DB-->>C: return newSeatMap (zones, seats)
      C-->>UI: return newSeatMap
      UI-->>O: show "Tạo sơ đồ sự kiện thành công" + fetchSeatMaps()
    end
  end
```

### 2.7 Chỉnh sửa sơ đồ
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Seat Map Editor UI
  participant C as :OrganizerSeatMapController
  participant DB as :Database: seatMaps
  O->>UI: clickEditSeatMap(seatMap) → openEdit()
  O->>UI: editSeatMap(name, zones, seats)
  O->>UI: clickSave() → handleSave(payload)
  UI->>C: updateSeatMap(seatMapId, name, status, zones, canvas)
  C->>DB: seatMap.findFirst(id, organizerId)
  DB-->>C: return seatMap
  alt [seatMap null]
    C-->>UI: return error 404
    UI-->>O: show error message
  else [status = ARCHIVED]
    C-->>UI: return error 400
    UI-->>O: show "Sơ đồ ghế đã lưu trữ, không thể chỉnh sửa"
  else [name trùng sơ đồ khác]
    C-->>UI: return error 409
    UI-->>O: show duplicated name message
  else [valid]
    C->>DB: $transaction{ replaceZonesForSeatMap(): ticketType.findMany → deleteMany ticketType, seat, zone → tạo lại; seatMap.update }
    alt [đã có vé / đơn hàng (soldQuantity, tickets, orderItems)]
      DB-->>C: reject
      C-->>UI: return error 409
      UI-->>O: show "Không thể thay đổi toàn bộ sơ đồ đã có vé hoặc đơn hàng..."
    else [chưa có vé]
      DB-->>C: return updatedSeatMap
      C-->>UI: return updatedSeatMap
      UI-->>O: show "Cập nhật sơ đồ sự kiện thành công" + fetchSeatMaps()
    end
  end
```

### 2.8 Xóa sơ đồ
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Seat Map List UI
  participant C as :OrganizerSeatMapController
  participant DB as :Database: seatMaps
  O->>UI: clickDeleteSeatMap(seatMap) → setDeleteTarget()
  UI-->>O: show confirm dialog
  O->>UI: confirmDelete() → handleDelete()
  UI->>C: deleteSeatMap(seatMapId)
  C->>DB: seatMap.findFirst(id, organizerId, include events)
  DB-->>C: return seatMap
  alt [seatMap null]
    C-->>UI: return error 404
    UI-->>O: show "Không thể xóa sơ đồ sự kiện"
  else [seatMap.events.length > 0]
    C-->>UI: return error 409
    UI-->>O: show "Không thể xóa sơ đồ ghế đang được gắn cho một sự kiện"
  else [not in use]
    C->>DB: seatMap.delete(id)
    DB-->>C: return deleted
    C-->>UI: return success
    UI-->>O: show "Xóa sơ đồ sự kiện thành công" + fetchSeatMaps()
  end
```

### 2.9 Xem chi tiết sơ đồ (trong chi tiết sự kiện)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Event Detail UI
  participant C as :OrganizerSeatMapController
  participant DB as :Database: seatMaps
  O->>UI: openEventDetailModal() → chọn tab sơ đồ
  UI->>C: getSeatMapDetail(seatMapId)
  C->>DB: seatMap.findFirst(id, organizerId, include zones, seats, events)
  DB-->>C: return seatMap
  alt [seatMap null / request error]
    C-->>UI: return error 404
    UI-->>O: displaySeatMapPreview() từ dữ liệu seatMap kèm trong chi tiết sự kiện
  else [found]
    C-->>UI: return seatMapDetail
    UI-->>O: displaySeatMapPreview()
  end
```

### 2.10 Tìm kiếm vé (TicketManagementPage)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Ticket Management UI
  participant C as :OrganizerTicketController
  participant DB as :Database: tickets
  O->>UI: openTicketManagement()
  UI->>C: getEvents(page) (nạp danh sách sự kiện cho dropdown)
  C-->>UI: return events
  O->>UI: chooseEvent(eventId)
  O->>UI: fillTicketCode(keyword) + chooseStatus(status) → handleSearch()
  UI->>C: getEventTickets(eventId, page, pageSize, keyword, status)
  UI->>C: getEventTicketStats(eventId)
  C->>DB: event.findFirst(eventId, organizerId)
  DB-->>C: return event
  alt [event null]
    C-->>UI: return error 404
    UI-->>O: show "Không thể tải danh sách vé"
  else [status not in TICKET_STATUSES]
    C-->>UI: return error 400
    UI-->>O: show error message
  else [valid]
    C->>DB: ticket.findMany(eventId, status, ticketCode contains keyword) + ticket.count() + user.findMany(buyers)
    DB-->>C: return tickets, total
    C->>DB: ticket.count by status + ticketType.findMany (thống kê)
    DB-->>C: return stats
    C-->>UI: return tickets, pagination, stats
    UI-->>O: displayTicketList(), displayStats()
  end
```

### 2.11 Xem chi tiết vé
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Ticket Management UI
  participant C as :OrganizerTicketController
  participant DB as :Database: tickets
  O->>UI: clickTicket(ticketId) → setSelectedTicketId()
  UI->>C: getTicketDetail(ticketId)
  C->>DB: ticket.findFirst(id, event.organizerId)
  DB-->>C: return ticket
  alt [ticket null / not of organizer's event]
    C-->>UI: return error 404
    UI-->>O: show "Không thể tải thông tin vé" + đóng panel
  else [found]
    C->>DB: user.findUnique(ticket.userId)
    DB-->>C: return owner
    C-->>UI: return ticketDetail
    UI-->>O: displayTicketDetail()
  end
```

### 2.12 Xem lịch sử giao dịch & số dư ví (WalletPage · loadWallet)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Wallet UI
  participant C as :WalletController
  participant DB as :Database: wallets
  O->>UI: openWalletPage() / chooseTransactionType / changePage
  UI->>C: getMyWallet(page, type) → getWalletOverview
  C->>DB: ensureWallet(userId) + walletTransaction.findMany/count(type) + withdrawRequest + walletTopup
  DB-->>C: return wallet, transactions, pagination
  alt [error]
    C-->>UI: return error
    UI-->>O: show "Không thể tải thông tin ví"
  else [success]
    C-->>UI: return wallet (balance, frozenBalance, availableBalance), transactions, paymentOptions
    UI-->>O: displayBalanceAndTransactions()
  end
```

### 2.13 Xem chi tiết giao dịch (TransactionDetailModal – không gọi BE)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Wallet UI
  O->>UI: clickTransaction(transaction)
  Note over UI: dữ liệu lấy từ danh sách transactions đã tải bởi getMyWallet
  UI-->>O: openTransactionDetailModal(type, amount, status, ...)
  O->>UI: clickClose()
  UI-->>O: closeModal()
```
Chi tiết một yêu cầu rút tiền (WithdrawDetailPanel):
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Withdraw Detail UI
  participant C as :WalletController
  participant DB as :Database: withdrawRequests
  O->>UI: clickWithdrawRequest(requestId)
  UI->>C: getWithdrawalDetail(requestId) → withdrawalDetail → getWithdrawRequest
  C->>DB: withdrawRequest.findFirst(id, userId)
  DB-->>C: return request
  alt [request null]
    C-->>UI: return error 404
    UI-->>O: show error message
  else [found]
    C-->>UI: return request
    UI-->>O: displayWithdrawDetail()
  end
```

### 2.14 Thêm tài khoản ngân hàng (BankAccountFormModal)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Bank Account UI
  participant C as :BankAccountController
  participant DB as :Database: userBankAccounts
  O->>UI: clickAddAccount()
  O->>UI: chooseBank() + fillAccountNumber() + fillAccountName() + chooseDefault()
  O->>UI: clickSave() → handleSubmit()
  alt [chưa chọn ngân hàng / số TK không phải 6–20 chữ số / thiếu tên chủ TK]
    UI-->>O: show validation error
  else [FE valid]
    UI->>C: createBankAccount(bankBin, bankCode, accountNumber, accountName, isDefault)
    alt [bank / accountNumber / accountName invalid]
      C-->>UI: return error 400
      UI-->>O: show error message
    else [valid]
      C->>DB: userBankAccount.count(userId) + userBankAccount.findFirst(userId, bankBin, accountNumber)
      DB-->>C: return count, existing
      alt [count >= MAX_ACCOUNTS_PER_USER]
        C-->>UI: return error 409
        UI-->>O: show limit message
      else [existing]
        C-->>UI: return error 409
        UI-->>O: show "Tài khoản ngân hàng này đã được lưu"
      else [ok]
        C->>DB: $transaction{ setDefaultInTransaction (nếu mặc định) + userBankAccount.create }
        DB-->>C: return newAccount
        C-->>UI: return newAccount
        UI-->>O: close modal + refresh list
      end
    end
  end
```

### 2.15 Sửa tài khoản ngân hàng
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Bank Account UI
  participant C as :BankAccountController
  participant DB as :Database: userBankAccounts
  O->>UI: clickEditAccount(account)
  O->>UI: editBankInfo() + clickSave() → handleSubmit()
  alt [FE validation fail]
    UI-->>O: show validation error
  else [FE valid]
    UI->>C: updateBankAccount(accountId, payload)
    C->>DB: getOwnedBankAccount(userId, id) → userBankAccount.findFirst
    DB-->>C: return account
    alt [account null]
      C-->>UI: return error 404
      UI-->>O: show "Không thể lưu tài khoản ngân hàng"
    else [payload invalid]
      C-->>UI: return error 400
      UI-->>O: show error message
    else [trùng TK khác]
      C->>DB: userBankAccount.findFirst(duplicate)
      C-->>UI: return error 409
      UI-->>O: show "Tài khoản ngân hàng này đã được lưu"
    else [valid]
      C->>DB: userBankAccount.update(data)
      DB-->>C: return updatedAccount
      C-->>UI: return updatedAccount
      UI-->>O: close modal + refresh list
    end
  end
```

### 2.16 Xóa tài khoản ngân hàng (BankAccountsPage · handleDelete)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Bank Account UI
  participant C as :BankAccountController
  participant DB as :Database: userBankAccounts
  O->>UI: clickDeleteAccount(account)
  UI-->>O: show confirm dialog
  O->>UI: confirmDelete() → handleDelete()
  UI->>C: deleteBankAccount(accountId)
  C->>DB: getOwnedBankAccount(userId, id) → userBankAccount.findFirst
  DB-->>C: return account
  alt [account null]
    C-->>UI: return error 404
    UI-->>O: show error message
  else [found]
    C->>DB: $transaction{ userBankAccount.delete(id) }
    opt [account.isDefault]
      C->>DB: userBankAccount.findFirst(latest) + userBankAccount.update(isDefault = true)
    end
    DB-->>C: return deleted
    C-->>UI: return success
    UI-->>O: refresh list
  end
```

### 2.17 Tạo yêu cầu rút tiền (WithdrawRequestModal)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Withdraw UI
  participant C as :WalletController
  participant DB as :Database: withdrawRequests
  O->>UI: clickWithdraw()
  UI->>C: listBankAccounts() + getWithdrawPolicy()
  C-->>UI: return accounts, policy (minAmount, maxAmount, fee)
  O->>UI: chooseAccount() + fillAmount() + fillNote()
  O->>UI: clickSubmit() → handleSubmit()
  alt [chưa chọn TK / chưa nhập số tiền / < minAmount / > maxAmount / > số dư khả dụng / sau phí ≤ 0]
    UI-->>O: show validation error
  else [FE valid]
    UI->>C: createWithdrawal(bankAccountId, amount, note, idempotencyKey)
    C->>DB: withdrawRequest.findUnique(idempotencyKey) + userBankAccount.findFirst(id, userId) + withdrawRequest.count(ACTIVE)
    DB-->>C: return replay?, bankAccount, pendingCount
    alt [amount invalid / < min / > max / chưa chọn TK / netAmount ≤ 0]
      C-->>UI: return error 400
      UI-->>O: show error message
    else [bankAccount null]
      C-->>UI: return error 404
      UI-->>O: show "Không tìm thấy tài khoản ngân hàng"
    else [pendingCount >= maxPendingRequests]
      C-->>UI: return error 409
      UI-->>O: show error message
    else [ok]
      C->>DB: $transaction{ ensureWallet + wallet.updateMany(frozenBalance += amount) + withdrawRequest.create(PENDING) + walletTransaction.create(WITHDRAW, amount 0) }
      alt [số dư khả dụng không đủ / ví vừa thay đổi]
        DB-->>C: reject
        C-->>UI: return error 409
        UI-->>O: show error message
      else [success]
        DB-->>C: return request
        C-->>UI: return request, requiresApproval = true (role ORGANIZER)
        UI-->>O: show "Yêu cầu rút tiền đã được gửi và đang chờ quản trị viên duyệt"
      end
    end
  end
```

### 2.18 Nạp tiền vào ví (TopupWalletModal – có cổng thanh toán)
```mermaid
sequenceDiagram
  actor O as :Organizer
  participant UI as :Wallet UI
  participant C as :WalletController
  participant PG as :Payment Gateway (SePay / PayOS)
  participant DB as :Database: walletTopups
  O->>UI: clickTopup()
  O->>UI: fillAmount() + chooseMethod(SEPAY / PAYOS)
  O->>UI: clickConfirm() → handleSubmit()
  alt [không có cổng khả dụng / amount < MIN_AMOUNT]
    UI-->>O: show validation error
  else [FE valid]
    UI->>C: createTopup(amount) / createTopupPayos(amount)
    alt [amount < MIN / > MAX]
      C-->>UI: return error 400
      UI-->>O: show error message
    else [cổng bị Admin tắt]
      C-->>UI: return error 409
      UI-->>O: show "Cổng thanh toán ... hiện đã bị tạm khoá"
    else [valid]
      C->>DB: walletTopup.create(reference, amount, status = PENDING)
      DB-->>C: return topup
      C-->>UI: return topup, checkout (SePay form) / checkoutUrl (PayOS)
      UI-->>O: redirect to gateway payment page
      O->>PG: pay(amount)
      PG-->>C: notify payment success (IPN/webhook)
      C->>DB: completeTopup(): walletTopup.updateMany(PAID) + creditWallet(): wallet.update + walletTransaction.create(WALLET_TOPUP)
      DB-->>C: return wallet
      PG-->>UI: redirect back to Wallet page (?topup=reference)
      UI->>C: syncTopupPayos(reference) rồi syncTopup(reference)
      C->>DB: walletTopup.findFirst(reference, userId)
      DB-->>C: return topup
      C-->>UI: return topup.status
      alt [status = PAID]
        UI-->>O: show "Nạp tiền thành công. Số dư ví đã được cập nhật." + loadWallet()
      else [chưa PAID]
        UI-->>O: show "Chưa nhận được xác nhận thanh toán..." và tải lại ví sau 4s/8s/15s
      end
    end
  end
```
