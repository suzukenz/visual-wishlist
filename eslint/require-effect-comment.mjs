function isUseEffectMember(member, react) {
  if (member.type !== "MemberExpression" || member.object !== react) {
    return false;
  }

  return member.computed
    ? member.property.type === "Literal" && member.property.value === "useEffect"
    : member.property.type === "Identifier" && member.property.name === "useEffect";
}

const requireEffectComment = {
  meta: {
    schema: [],
    messages: {
      missingComment: "Describe the external resource synchronized by this useEffect.",
    },
  },
  create(context) {
    const { sourceCode } = context;

    function checkCall(callee) {
      const call = callee.parent;
      if (call.type !== "CallExpression" || call.callee !== callee) return;

      const hasComment = sourceCode.getCommentsBefore(call).some((comment) => {
        const text = comment.value.trim();
        return (
          text.length > 0 && !text.startsWith("eslint-") &&
          call.loc.start.line <= comment.loc.end.line + 1
        );
      });

      if (!hasComment) context.report({ node: call, messageId: "missingComment" });
    }

    return {
      ImportDeclaration(node) {
        if (node.source.value !== "react") return;

        for (const specifier of node.specifiers) {
          const namedImport = specifier.type === "ImportSpecifier";
          if (namedImport && (specifier.imported.name ?? specifier.imported.value) !== "useEffect") {
            continue;
          }

          const [binding] = sourceCode.getDeclaredVariables(specifier);
          for (const { identifier } of binding?.references ?? []) {
            if (namedImport) {
              checkCall(identifier);
            } else if (isUseEffectMember(identifier.parent, identifier)) {
              checkCall(identifier.parent);
            }
          }
        }
      },
    };
  },
};

export default requireEffectComment;
