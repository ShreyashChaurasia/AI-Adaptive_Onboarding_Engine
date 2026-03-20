"""
Hallucination Guard — validates that all cited module IDs in reasoning
traces actually exist in the course catalog.

If any invalid IDs are found, a HallucinationError is raised with details.
All validation failures are logged.
"""

import logging
from typing import List, Set

from app.llm_layer.schemas import ReasoningTrace
from app.path_planner.schemas import CatalogModule

logger = logging.getLogger(__name__)


class HallucinationError(Exception):
    """Raised when the LLM cites module IDs that don't exist in the catalog."""

    def __init__(self, invalid_ids: Set[str]):
        self.invalid_ids = invalid_ids
        super().__init__(f"Invalid module IDs cited: {invalid_ids}")


def validate_recommendations(
    traces: List[ReasoningTrace],
    catalog: List[CatalogModule],
) -> bool:
    """
    Validate that every module ID cited in reasoning traces exists in the catalog.

    Args:
        traces: List of ReasoningTrace objects to validate.
        catalog: The ground-truth catalog of available modules.

    Returns:
        True if all cited IDs are valid.

    Raises:
        HallucinationError: If any cited module ID is not in the catalog.
    """
    catalog_ids: Set[str] = {m.id for m in catalog}

    cited_ids: Set[str] = set()
    for trace in traces:
        cited_ids.add(trace.module_id)
        cited_ids.add(trace.catalog_source)

    invalid = cited_ids - catalog_ids

    if invalid:
        logger.warning(
            "Hallucination guard FAILED — invalid module IDs: %s", invalid
        )
        raise HallucinationError(invalid)

    logger.info(
        "Hallucination guard PASSED — all %d cited IDs are valid.", len(cited_ids)
    )
    return True


def extract_module_ids(text: str) -> Set[str]:
    """
    Extract module IDs (MOD-XXX pattern) from free-text LLM output.

    Args:
        text: Raw LLM response string.

    Returns:
        Set of extracted module ID strings.
    """
    import re
    return set(re.findall(r"MOD-\d{3}", text))
