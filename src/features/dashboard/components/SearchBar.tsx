'use client';

import { useEffect } from 'react';
import { useSearchStore } from '../hooks/useSearchStore';
import SelectBox from './SelectBox';

const SearchBar = () => {
  const {
    statusFilter,
    categoryFilter,
    searchKeyword,
    setStatusFilter,
    setCategoryFilter,
    setSearchKeyword,
  } = useSearchStore();

  const statusOptions = [
    { label: '상태 전체', value: '' },
    { label: '수강 중', value: 'active' },
    { label: '완료', value: 'completed' },
    { label: '취소', value: 'cancelled' },
  ];

  const categoryOptions = [
    { label: '카테고리 전체', value: '' },
    { label: '영어', value: 'english' },
    { label: '수학', value: 'math' },
    { label: '과학', value: 'science' },
    { label: '코딩', value: 'coding' },
  ];

  useEffect(() => {
    setStatusFilter('');
    setCategoryFilter('');
    setSearchKeyword('');
  }, [setStatusFilter, setCategoryFilter, setSearchKeyword]);

  return (
    <div className="flex flex-col sm:flex-row gap-3 bg-zinc-50 dark:bg-zinc-800 p-4 rounded-xl shadow-md items-center mb-8">
      {/* 상태 필터 */}
      <SelectBox
        label="수강 상태"
        value={statusFilter}
        setValue={setStatusFilter}
        options={statusOptions}
        width="w-25"
      />

      {/* 카테고리 필터 */}
      <SelectBox
        label="강좌 카테고리"
        value={categoryFilter}
        setValue={setCategoryFilter}
        options={categoryOptions}
        width="w-35"
      />

      {/* 검색창 */}
      <label className="w-full sm:flex-1">
        <span className="sr-only">수강 강좌 검색</span>
        <input
          type="text"
          placeholder="강좌 이름 / 강사 이름 검색"
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 p-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-gray-100 dark:focus-visible:outline-zinc-100"
        />
      </label>
    </div>
  );
};

export default SearchBar;
