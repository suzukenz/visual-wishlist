## Development Workflow

実装完了後、以下のコマンドを**必ず実行**し、すべてのチェックに合格すること：

```bash
pnpm run typecheck  # TypeScriptの型チェック
pnpm run lint       # ESLintによる静的解析
```

すべての警告はエラーとして扱い、解決してからコミットすること。

## Implementation Policies

### Type Safety

- 型定義と関数の引数・戻り値には型を明示する。`any` の使用は禁止。

### Minimal Implementation

- 現在の要件に必要な実装に絞り、設計パターンは採用する理由が明確な場合に使う。
- 新しい依存関係は既存の手段で解決できない場合に追加する。
- 同じ処理が 3 回以上現れたら抽象化を検討する。

### React useEffect Policy

useEffect must be used only for synchronizing with the external world —
for example: API calls, WebSocket connections, browser APIs, external store subscriptions, or timers.
In all other cases, it must not be used.

Anti-patterns
• Copying props or derived values into local state
• Running logic in response to flag changes
• Handling user actions inside effects instead of event handlers
• Updating derived or validation states within effects
• Performing one-time initialization with an empty dependency array (use useMemo instead)

Principles

1. Compute during render when a value can be derived from props or state.
2. Handle user actions in event handlers, not in effects.
3. Keep effects only for real side effects that touch external systems.
4. Whenever you write a useEffect, add a short comment explaining what external resource it synchronizes with.
