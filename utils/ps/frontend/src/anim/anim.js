// import styles from "@/application/ui/container/ui/Container.module.scss";
import classNames from "classnames";

export function anim(className = "container", type = "opacity", del = 0) {
  // return classNames(styles.ContainerItem, styles[`ContainerItem${type}`], styles[`ContainerItemDel${del}`])
  return classNames(`${className}__item ${className}__item_${type} ${className}__item_del-${del}`);
}
