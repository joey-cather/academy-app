'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useCallback, useEffect, useRef } from 'react';

const SEARCH_DELAY_MS = 250;

const CourseSearch = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentKeyword = searchParams.get('keyword') ?? '';

  const [inputValue, setInputValue] = useState(currentKeyword);
  const [previousKeyword, setPreviousKeyword] = useState(currentKeyword);
  const [submittedKeyword, setSubmittedKeyword] = useState(currentKeyword);
  const [isComposing, setIsComposing] = useState(false);
  const searchParamsRef = useRef(searchParams);
  const submittedKeywordRef = useRef(currentKeyword);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    searchParamsRef.current = searchParams;
  }, [searchParams]);

  useEffect(() => {
    if (currentKeyword === submittedKeywordRef.current) return;
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    submittedKeywordRef.current = currentKeyword;
  }, [currentKeyword]);

  if (previousKeyword !== currentKeyword && !isComposing) {
    setPreviousKeyword(currentKeyword);
    if (currentKeyword !== submittedKeyword) {
      setSubmittedKeyword(currentKeyword);
      setInputValue(currentKeyword);
    }
  }

  useEffect(
    () => () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    },
    []
  );

  const scheduleSearch = useCallback(
    (keyword: string) => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(() => {
        const newParams = new URLSearchParams(searchParamsRef.current);
        if (keyword) newParams.set('keyword', keyword);
        else newParams.delete('keyword');
        if ((searchParamsRef.current.get('keyword') ?? '') === keyword) return;
        submittedKeywordRef.current = keyword;
        setSubmittedKeyword(keyword);
        router.push(`/courses?${newParams.toString()}`);
      }, SEARCH_DELAY_MS);
    },
    [router]
  );

  return (
    <div className="flex flex-col sm:flex-row gap-3 bg-zinc-50 dark:bg-zinc-800 p-4 rounded-xl shadow-md items-center mb-8">
      {/* 검색창 */}
      <label className="w-full sm:flex-1">
        <span className="sr-only">강좌 검색</span>
        <input
          type="text"
          placeholder="강좌 이름 검색"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (!isComposing) scheduleSearch(e.target.value);
          }}
          onCompositionStart={() => {
            if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
            setIsComposing(true);
          }}
          onCompositionEnd={(e) => {
            setIsComposing(false);
            scheduleSearch(e.currentTarget.value);
          }}
          className="w-full rounded-lg border border-zinc-300 p-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-gray-100 dark:focus-visible:outline-zinc-100"
        />
      </label>
    </div>
  );
};

export default CourseSearch;
