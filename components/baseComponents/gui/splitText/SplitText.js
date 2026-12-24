import React from "react";
import * as PropTypes from "prop-types";
import classNames from "classnames";
import styles from "./SplitText.module.scss";
import PE from "@/components/baseComponents/gui/pElement/PElement";
import {safeHTML} from "@PS/frontend";

export default function SplitText({
  className,
  separator = " ",
  text,
  tag = "span",
  tagChildren = "span",
  animationStagger = "textStaggerSettings",
  animationChunk = "fadeOpacity",
}) {
  const Tag = PE[tag];
  const TagChildren = PE[tagChildren];
  return (
    <Tag className={classNames(styles.splitText, className)} animation={animationStagger}>
      {text?.split(separator).map((word, index) => (
        <TagChildren animation={animationChunk} key={`text-word-${index}`}>
          {safeHTML(`${word}&nbsp;`)}
        </TagChildren>
      ))}
    </Tag>
  );
}
SplitText.propTypes = {
  className: PropTypes.string,
  /*разделитель*/
  separator: PropTypes.string,
  /*сам текст*/
  text: PropTypes.string,
  /*настройка задержек между чанками*/
  animationStagger: PropTypes.string,
  /*настройка анимации чанка*/
  animationChunk: PropTypes.string,
};
