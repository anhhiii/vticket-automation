# Lược đồ tuần tự – Diễn đàn & Chatbot AI (đối chiếu code thật)
Lifeline: :User · :UI · :Controller (gồm service) · :Database. Chatbot thêm :Gemini AI (dịch vụ ngoài).
Tên hàm gọi UI→Controller là tên thật (FE `forumService.js`/`chatbot.service.js` trùng tên BE). Tên hàm UI nội bộ (handleReact, handleSubmit…) lấy từ hook/component thật.
Dán từng khối vào https://mermaid.live để xuất PNG.

## 1. Xem danh sách bài viết (ForumListPage · useForumPosts)
```mermaid
sequenceDiagram
  actor U as :User / :Guest
  participant UI as :Forum UI
  participant C as :ForumController
  participant DB as :Database: posts
  U->>UI: openForumPage() / fillKeyword / chooseSort / chooseEventFilter
  UI->>C: getPosts(page, limit, keyword, eventId, mine, liked, sortBy)
  alt [mine or liked = true and not logged in]
    C-->>UI: return error 401
    UI-->>U: show login required message
  else [eventId invalid]
    C-->>UI: return error 400
    UI-->>U: show error message
  else [valid]
    C->>DB: post.findMany(where status = VISIBLE, keyword, eventId) + post.count()
    DB-->>C: return posts, total
    C-->>UI: return posts, pagination
    UI-->>U: displayPostList()
  end
```

## 2. Xem chi tiết bài viết (PostDetailPage · usePostDetail.refreshPost)
```mermaid
sequenceDiagram
  actor U as :User / :Guest
  participant UI as :Post Detail UI
  participant C as :ForumController
  participant DB as :Database: posts
  U->>UI: clickPost(postId)
  UI->>C: getPostDetail(postId)
  alt [postId invalid]
    C-->>UI: return error 400
    UI-->>U: show error message
  else [valid id]
    C->>DB: post.findUnique(postId, include author, event, reactions, comments)
    DB-->>C: return post
    alt [post null / status = DELETED / status = HIDDEN and not author]
      C-->>UI: return error 404
      UI-->>U: show post not found message
    else [post visible]
      C-->>UI: return postDetail (with comments, reactions)
      UI-->>U: displayPostAndComments()
    end
  end
```

## 3. Đăng bài viết (PostFormModal · handleSubmit)
Form không có ô tiêu đề: FE tự lấy dòng đầu của nội dung (tối đa 120 ký tự) làm `title`.
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Post Form UI
  participant C as :ForumController
  participant DB as :Database: posts
  U->>UI: clickCreatePost()
  alt [not logged in]
    UI-->>U: redirectToLogin()
  else [logged in]
    U->>UI: fillContent(content, mediaUrls, gifUrl, eventId)
    U->>UI: clickSubmit()
    alt [content.trim().length < 5]
      UI-->>U: show "Nội dung bài viết cần ít nhất 5 ký tự"
    else [content valid]
      UI->>C: createPost(title = first line, content, mediaUrls, gifUrl, eventId)
      C->>DB: validate input + event.findFirst(eventId) (nếu gắn sự kiện)
      DB-->>C: return event
      alt [title/content invalid, mediaUrls > 4, gifUrl invalid, eventId invalid or not taggable]
        C-->>UI: return error 400/404
        UI-->>U: show submitError message
      else [input correct]
        C->>DB: post.create(authorId, title, content, mediaUrls, gifUrl, eventId, status = VISIBLE)
        DB-->>C: return newPost
        C-->>UI: return newPost
        UI-->>U: closeModal() + refreshPosts()
      end
    end
  end
```

## 4a. Sửa bài viết (PostFormModal – editingPost)
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Post Form UI
  participant C as :ForumController
  participant DB as :Database: posts
  U->>UI: clickEditPost(post)
  U->>UI: fillContent(...) + clickSubmit()
  UI->>C: updatePost(postId, title, content, mediaUrls, gifUrl, eventId)
  C->>DB: post.findUnique(postId)
  DB-->>C: return post
  alt [post null]
    C-->>UI: return error 404
    UI-->>U: show submitError message
  else [authorId != userId]
    C-->>UI: return error 403
    UI-->>U: show permission denied message
  else [status = HIDDEN]
    C-->>UI: return error 400
    UI-->>U: show post hidden message
  else [payload invalid or empty]
    C-->>UI: return error 400
    UI-->>U: show submitError message
  else [is author]
    C->>DB: post.update(data)
    DB-->>C: return updatedPost
    C-->>UI: return updatedPost
    UI-->>U: closeModal() + refreshPosts()
  end
```

## 4b. Xóa bài viết (useForumPosts.handleConfirmDelete / usePostDetail.handleDeletePost)
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Forum UI
  participant C as :ForumController
  participant DB as :Database: posts
  U->>UI: clickDeletePost(post)
  UI-->>U: show confirm dialog
  U->>UI: confirmDelete()
  UI->>C: deletePost(postId)
  C->>DB: post.findUnique(postId)
  DB-->>C: return post
  alt [post null]
    C-->>UI: return error 404
    UI-->>U: show error message
  else [authorId != userId]
    C-->>UI: return error 403
    UI-->>U: show permission denied message
  else [is author]
    C->>DB: post.update(status = DELETED)
    DB-->>C: return result
    C-->>UI: return success
    UI-->>U: show "Đã xóa bài viết" + refreshPosts() (trang chi tiết: về danh sách)
  end
```

## 5a. Bình luận / trả lời bình luận (CommentSection · CommentComposer)
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Comment UI
  participant C as :ForumController
  participant DB as :Database: comments
  U->>UI: fillComment(content, mediaUrls, gifUrl)
  U->>UI: clickSendComment()
  alt [content empty and no media and no gif]
    UI-->>U: show empty comment message
  else [has content]
    UI->>C: createComment(postId, content, parentId, mediaUrls, gifUrl)
    C->>DB: post.findUnique(postId) (+ comment.findUnique(parentId) nếu trả lời)
    DB-->>C: return post, parentComment
    alt [not logged in / content invalid]
      C-->>UI: return error 401/400
      UI-->>U: show error message
    else [post not found or not VISIBLE]
      C-->>UI: return error 404
      UI-->>U: show post unavailable message
    else [parent invalid or not in this post]
      C-->>UI: return error 400
      UI-->>U: show error message
    else [valid]
      C->>DB: comment.create(postId, authorId, content, parentId, status = VISIBLE)
      DB-->>C: return newComment
      C-->>UI: return newComment
      UI-->>U: refreshPost() → getPostDetail(postId), displayNewComment()
    end
  end
```

## 5b. Sửa / Xóa bình luận (CommentItem · CommentSection)
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Comment UI
  participant C as :ForumController
  participant DB as :Database: comments
  U->>UI: clickEditComment() + clickSave() / clickDeleteComment() + confirm
  UI->>C: updateComment(commentId, content, mediaUrls, gifUrl) / deleteComment(commentId)
  C->>DB: comment.findUnique(commentId)
  DB-->>C: return comment
  alt [comment null]
    C-->>UI: return error 404
    UI-->>U: show error message
  else [authorId != userId]
    C-->>UI: return error 403
    UI-->>U: show permission denied message
  else [updateComment and status = HIDDEN]
    C-->>UI: return error 400
    UI-->>U: show comment hidden message
  else [is author]
    C->>DB: comment.update(data) / comment.update(status = DELETED)
    DB-->>C: return result
    C-->>UI: return success
    UI-->>U: refreshPost()
  end
```

## 6. Thả / đổi / hủy cảm xúc (ReactionBar · handleReact)
```mermaid
sequenceDiagram
  actor U as :User
  participant UI as :Forum UI
  participant C as :ForumController
  participant DB as :Database: reactions
  U->>UI: clickReaction(postId, type)
  alt [not logged in]
    UI-->>U: redirectToLogin()
  else [logged in]
    UI->>C: toggleReaction(postId, type)
    alt [type not in VALID_REACTION_TYPES / postId invalid]
      C-->>UI: return error 400
      UI-->>U: show "Không thể thả cảm xúc"
    else [valid]
      C->>DB: post.findUnique(postId)
      DB-->>C: return post
      alt [post null or status != VISIBLE]
        C-->>UI: return error 404
        UI-->>U: show error message
      else [post visible]
        C->>DB: reaction.findUnique(postId_userId)
        DB-->>C: return existing
        alt [existing = null]
          C->>DB: reaction.create(postId, userId, type) → action = ADDED
        else [existing.type = type]
          C->>DB: reaction.delete(id) → action = REMOVED
        else [existing.type != type]
          C->>DB: reaction.update(type) → action = UPDATED
        end
        C->>DB: reaction.findMany(postId)
        DB-->>C: return reactions
        C-->>UI: return action, reactions
        UI-->>U: updateReactionCount()
      end
    end
  end
```

## 7. Chatbot AI – mở khung chat, nạp lịch sử (ChatbotWidget · useChatbot)
```mermaid
sequenceDiagram
  actor U as :User / :Guest
  participant UI as :Chatbot UI
  participant C as :ChatbotController
  participant DB as :Database: chatSessions
  U->>UI: openChatbot()
  alt [Guest]
    UI-->>U: load history from localStorage (vticket_guest_chat_history)
  else [logged in]
    UI->>C: getSessions()
    C->>DB: chatSession.findMany(userId, orderBy updatedAt desc, take 20)
    DB-->>C: return sessions
    C-->>UI: return sessions
    opt [sessions.length > 0]
      UI->>C: getSessionDetail(latestSessionId)
      C->>DB: chatSession.findFirst(id, userId, include messages)
      DB-->>C: return session
      C-->>UI: return session (messages)
    end
    UI-->>U: displayMessages()
  end
```

## 8. Chatbot AI – gửi tin nhắn (useChatbot.sendMessage → chatbotService.sendMessage)
Controller đi qua middleware: `chatbotLimiter` (20 yêu cầu/phút), `optionalAuthenticate`, `allowGuestOrUser` (ADMIN/ORGANIZER → 403). Gemini tự quyết định gọi tool trong `executeTool`.
```mermaid
sequenceDiagram
  actor U as :User / :Guest
  participant UI as :Chatbot UI
  participant C as :ChatbotController
  participant G as :Gemini AI
  participant DB as :Database
  U->>UI: fillMessage(text)
  U->>UI: clickSend()
  alt [text.trim() empty or isLoading]
    UI-->>U: ignore (không gửi)
  else [valid text]
    UI-->>U: displayUserMessage()
    UI->>C: sendMessage(message, sessionId, history)
    alt [> 20 requests/min]
      C-->>UI: return error 429
    else [role ADMIN / ORGANIZER]
      C-->>UI: return error 403
    else [message empty or GEMINI_API_KEY missing]
      C-->>UI: return error 400
    else [passed]
      alt [logged in and sessionId]
        C->>DB: chatSession.findFirst(id, userId, include 6 messages)
        DB-->>C: return session
        opt [session null]
          C-->>UI: return error 404
        end
      else [logged in, no sessionId]
        C->>DB: chatSession.create(userId, title)
        DB-->>C: return newSession
      else [Guest]
        Note over C: dùng history do FE gửi (6 tin gần nhất)
      end
      loop [tối đa 5 vòng]
        C->>G: generateWithFallback() → ai.models.generateContent(model, contents, systemInstruction, tools)
        alt [error 503 / 429 / UNAVAILABLE]
          C->>G: thử FALLBACK_MODELS kế tiếp
        else [other error]
          G-->>C: throw error
        end
        G-->>C: return functionCalls hoặc text
        opt [functionCalls]
          C->>DB: executeTool(name, args, user) → event.findMany / event.findUnique / order.findMany / ticket.findMany / supportTicket.create
          DB-->>C: return toolResult
        end
      end
      alt [Gemini error]
        C-->>UI: return error
        UI-->>U: displayBotMessage(err.message hoặc "Xin lỗi, hệ thống đang bận...")
      else [success]
        opt [logged in]
          C->>DB: chatMessage.createMany(user, model) + chatSession.update(updatedAt)
        end
        C-->>UI: return sessionId, reply, suggestedEvents, supportTicketId, supportInfo
        UI-->>U: displayBotMessage(reply, suggestedEvents)
      end
    end
  end
```
