import { useState } from "react";
import type { Message } from "../types";
import "./MessageItem.css";

interface MessageItemProps {
  message: Message;
}

function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("复制失败：", error);
    }
  };

  return (
    <div
      className={`message-item${isUser ? " message-item--user" : " message-item--assistant"}`}
    >
      {!isUser && (
        <div className="message-item__avatar" aria-hidden="true">
          AI
        </div>
      )}

      <div className="message-item__content">
        {!isUser && (
          <button
            className="message-item__copy"
            onClick={handleCopy}
            title="复制回复"
            type="button"
          >
            {copied ? "已复制" : "复制"}
          </button>
        )}

        <div className="message-item__bubble">{message.content}</div>
      </div>
    </div>
  );
}

export default MessageItem;
