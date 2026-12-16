import { expect, it } from 'vitest';
import { serializeJsonLd } from './seo';

it('구조화 데이터의 스크립트 종료 문자열을 이스케이프한다', () => {
  const value = { name: '</script><script>alert(1)</script>' };
  const serialized = serializeJsonLd(value);

  expect(serialized).not.toContain('</script>');
  expect(JSON.parse(serialized)).toEqual(value);
});
