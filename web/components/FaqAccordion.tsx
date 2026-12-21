"use client";

import { useState } from "react";

interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="cp-faq-list">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={item.q}
            className="cp-faq-item"
            data-open={isOpen ? "true" : "false"}
          >
            <button
              type="button"
              className="cp-faq-trigger"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : i)}
            >
              <span>{item.q}</span>
              <span className="cp-faq-icon" aria-hidden="true">+</span>
            </button>
            <div className="cp-faq-collapse" data-open={isOpen ? "true" : "false"}>
              <div className="cp-faq-inner">
                <p>{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
