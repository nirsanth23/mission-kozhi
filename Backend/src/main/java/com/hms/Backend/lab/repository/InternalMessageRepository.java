package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.InternalMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface InternalMessageRepository extends JpaRepository<InternalMessage, Long> {

    // Inbox: messages received by this user, not deleted by receiver, ordered newest first
    @Query("SELECT m FROM InternalMessage m WHERE m.receiverUsername = :username AND m.isDeletedByReceiver = false ORDER BY m.sentAt DESC")
    List<InternalMessage> findInbox(@Param("username") String username);

    // Sent: messages sent by this user, not deleted by sender
    @Query("SELECT m FROM InternalMessage m WHERE m.senderUsername = :username AND m.isDeletedBySender = false ORDER BY m.sentAt DESC")
    List<InternalMessage> findSent(@Param("username") String username);

    // Unread count
    @Query("SELECT COUNT(m) FROM InternalMessage m WHERE m.receiverUsername = :username AND m.isRead = false AND m.isDeletedByReceiver = false")
    Long countUnread(@Param("username") String username);

    // Thread: original message + all replies
    @Query("SELECT m FROM InternalMessage m WHERE m.id = :parentId OR m.parentMessageId = :parentId ORDER BY m.sentAt ASC")
    List<InternalMessage> findThread(@Param("parentId") Long parentId);
}
